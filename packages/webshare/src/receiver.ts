import { getBlockEnd, getBytesPerSecond, getTotal } from "./chunks.js";
import { decodeFrame, encodeFrame } from "./frames.js";
import { type IFileMeta, type TransferConnection, type TransferProgress, TransferRejected } from "./types.js";

export interface ReceiverEventMap {
  connected: CustomEvent<TransferConnection>;
  disconnected: Event;
  error: CustomEvent<Error>;
  reconnect: Event;
  transferrate: CustomEvent<number>;
  incoming: CustomEvent<IFileMeta>;
  progress: CustomEvent<TransferProgress<IFileMeta>>;
  completed: CustomEvent<File>;
  cancelled: Event;
}

export type Connect = () => Promise<TransferConnection>;

export interface ReceiverOptions {
  retryDelays?: number[];
  stallTimeout?: number;
  giveUpAfter?: number;
}

type ReceiverListener<Type extends keyof ReceiverEventMap> = (event: ReceiverEventMap[Type]) => void;

export interface Receiver {
  addEventListener<Type extends keyof ReceiverEventMap>(
    type: Type,
    listener: ReceiverListener<Type>,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<Type extends keyof ReceiverEventMap>(
    type: Type,
    listener: ReceiverListener<Type>,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | EventListenerOptions,
  ): void;
}

const DEFAULT_RETRY_DELAYS = [1000, 2000, 4000, 8000, 10000];
const DEFAULT_STALL_TIMEOUT = 15000;
const DEFAULT_GIVE_UP_AFTER = 5 * 60 * 1000;
const CLOSE_DELAY = 1000;

export class Receiver extends EventTarget {
  connection?: TransferConnection;

  meta?: IFileMeta;

  total = 0;

  nextIndex = 0;

  bytesReceived = 0;

  isCompleted = false;

  isCancelled = false;

  private chunks: Uint8Array<ArrayBuffer>[] = [];

  private blockEnd = 0;

  private blockStartedAt = 0;

  private blockStartBytes = 0;

  private attempt = 0;

  private failingSince?: number;

  private stallTimer?: ReturnType<typeof setTimeout>;

  constructor(
    private readonly connect: Connect,
    readonly id: string,
    private readonly options: ReceiverOptions = {},
  ) {
    super();
    void this.open();
  }

  get isActive() {
    return !this.isCompleted && !this.isCancelled;
  }

  private async open() {
    let connection: TransferConnection;
    try {
      connection = await this.connect();
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      if (error instanceof TransferRejected) {
        this.fail(error);
      } else {
        this.retry(error);
      }
      return;
    }
    if (!this.isActive) {
      connection.close();
      return;
    }
    this.attach(connection);
  }

  private attach(connection: TransferConnection) {
    this.connection = connection;
    connection.on("data", (data) => {
      if (this.connection === connection) {
        this.handleFrame(connection, data);
      }
    });
    connection.on("close", () => this.lost(connection, new Error("Connection to the sender was lost")));
    connection.on("error", (err) => this.lost(connection, err));
    const onOpen = () => {
      if (this.connection !== connection) {
        return;
      }
      this.dispatchEvent(new CustomEvent("connected", { detail: connection }));
      this.armStall(connection);
    };
    if (connection.open) {
      onOpen();
    } else {
      connection.on("open", onOpen);
    }
  }

  private lost(connection: TransferConnection, err: Error) {
    if (this.connection !== connection) {
      return;
    }
    this.connection = undefined;
    clearTimeout(this.stallTimer);
    connection.close();
    if (!this.isActive) {
      return;
    }
    this.dispatchEvent(new Event("disconnected"));
    this.retry(err);
  }

  private retry(err: Error) {
    if (!this.isActive) {
      return;
    }
    this.dispatchEvent(new CustomEvent("error", { detail: err }));
    const now = Date.now();
    this.failingSince ??= now;
    if (now - this.failingSince >= (this.options.giveUpAfter ?? DEFAULT_GIVE_UP_AFTER)) {
      this.fail(new Error("Unable to reach the sender"));
      return;
    }
    const delays = this.options.retryDelays ?? DEFAULT_RETRY_DELAYS;
    const delay = delays[Math.min(this.attempt, delays.length - 1)];
    this.attempt++;
    setTimeout(() => {
      if (this.isActive) {
        this.dispatchEvent(new Event("reconnect"));
        void this.open();
      }
    }, delay);
  }

  private fail(err: Error) {
    if (!this.isActive) {
      return;
    }
    this.isCancelled = true;
    clearTimeout(this.stallTimer);
    this.dispatchEvent(new CustomEvent("error", { detail: err }));
    this.dispatchEvent(new Event("cancelled"));
    this.connection?.close();
  }

  private armStall(connection: TransferConnection) {
    clearTimeout(this.stallTimer);
    this.stallTimer = setTimeout(
      () => this.lost(connection, new Error("Transfer stalled")),
      this.options.stallTimeout ?? DEFAULT_STALL_TIMEOUT,
    );
  }

  private handleFrame(connection: TransferConnection, data: unknown) {
    if (!this.isActive) {
      return;
    }
    const frame = decodeFrame(data);
    this.armStall(connection);
    switch (frame?.case) {
      case "meta":
        return this.handleMeta(connection, frame.value);
      case "chunk":
        return this.handleChunk(connection, frame.value.index, frame.value.data);
      case "cancel":
        this.isCancelled = true;
        clearTimeout(this.stallTimer);
        this.dispatchEvent(new Event("cancelled"));
        connection.close();
        return;
    }
  }

  private handleMeta(connection: TransferConnection, meta: IFileMeta) {
    this.attempt = 0;
    this.failingSince = undefined;
    if (!this.meta) {
      this.meta = { name: meta.name, size: meta.size, type: meta.type };
      this.total = getTotal(meta.size);
      this.dispatchEvent(new CustomEvent("incoming", { detail: this.meta }));
    }
    if (this.nextIndex >= this.total) {
      this.finish(connection);
      return;
    }
    this.requestBlock(connection);
  }

  private handleChunk(connection: TransferConnection, index: number, data: Uint8Array) {
    if (index !== this.nextIndex || !this.meta) {
      return;
    }
    this.chunks.push(data.slice());
    this.nextIndex++;
    this.bytesReceived += data.byteLength;
    this.dispatchEvent(new CustomEvent("progress", { detail: { file: this.meta, bytes: this.bytesReceived } }));
    if (this.nextIndex >= this.total) {
      this.finish(connection);
      return;
    }
    if (this.nextIndex === this.blockEnd) {
      this.requestBlock(connection);
    }
  }

  private requestBlock(connection: TransferConnection) {
    const now = Date.now();
    if (this.blockStartedAt && this.nextIndex === this.blockEnd) {
      const bytes = this.bytesReceived - this.blockStartBytes;
      this.dispatchEvent(new CustomEvent("transferrate", { detail: getBytesPerSecond(bytes, this.blockStartedAt, now) }));
    }
    this.blockStartedAt = now;
    this.blockStartBytes = this.bytesReceived;
    this.blockEnd = getBlockEnd(this.total, this.nextIndex);
    connection.send(encodeFrame({ case: "request", value: { index: this.nextIndex, count: this.blockEnd - this.nextIndex } }));
  }

  private finish(connection: TransferConnection) {
    this.isCompleted = true;
    clearTimeout(this.stallTimer);
    connection.send(encodeFrame({ case: "complete", value: {} }));
    const file = new File(this.chunks, this.meta!.name, { type: this.meta!.type });
    this.chunks = [];
    this.dispatchEvent(new CustomEvent("completed", { detail: file }));
    setTimeout(() => connection.close(), CLOSE_DELAY);
  }

  cancel() {
    if (!this.isActive) {
      return this;
    }
    this.isCancelled = true;
    clearTimeout(this.stallTimer);
    const connection = this.connection;
    connection?.send(encodeFrame({ case: "cancel", value: {} }));
    setTimeout(() => connection?.close(), CLOSE_DELAY);
    return this;
  }

  download(file: File) {
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.setAttribute("download", file.name);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
}
