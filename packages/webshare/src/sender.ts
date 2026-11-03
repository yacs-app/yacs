import { CHUNKS_PER_REQ, getByteRange, getBytesPerSecond, getTotal, slice } from "./chunks.js";
import { decodeFrame, encodeFrame } from "./frames.js";
import type { TransferConnection, TransferProgress } from "./types.js";

export interface SenderEventMap {
  connected: CustomEvent<TransferConnection>;
  disconnected: Event;
  error: CustomEvent<Error>;
  transferrate: CustomEvent<number>;
  progress: CustomEvent<TransferProgress<File>>;
  completed: CustomEvent<File>;
  cancelled: Event;
}

export interface SenderOptions {
  authorize?(metadata: unknown): Promise<string | null>;
}

const ANONYMOUS = "receiver";

type SenderListener<Type extends keyof SenderEventMap> = (event: SenderEventMap[Type]) => void;

export interface Sender {
  addEventListener<Type extends keyof SenderEventMap>(
    type: Type,
    listener: SenderListener<Type>,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<Type extends keyof SenderEventMap>(
    type: Type,
    listener: SenderListener<Type>,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | EventListenerOptions,
  ): void;
}

const CLOSE_DELAY = 1000;

export class Sender extends EventTarget {
  connection?: TransferConnection;

  isCompleted = false;

  isCancelled = false;

  readonly total: number;

  bytesSent = 0;

  private receiver?: string;

  constructor(
    readonly file: File,
    readonly id: string,
    private readonly options: SenderOptions = {},
  ) {
    super();
    this.total = getTotal(file.size);
  }

  get isActive() {
    return !this.isCancelled && !this.isCompleted;
  }

  get isConnected() {
    return Boolean(this.connection);
  }

  async accept(connection: TransferConnection) {
    const receiver = this.isActive ? await this.identify(connection.metadata) : null;
    const previous = this.connection;
    if (!receiver || !this.isActive || (previous && receiver !== this.receiver)) {
      connection.close();
      return;
    }
    this.receiver = receiver;
    if (previous) {
      this.connection = undefined;
      previous.close();
    }
    this.attach(connection);
  }

  private async identify(metadata: unknown) {
    if (!this.options.authorize) {
      return ANONYMOUS;
    }
    try {
      return await this.options.authorize(metadata);
    } catch {
      return null;
    }
  }

  private attach(connection: TransferConnection) {
    this.connection = connection;
    connection.on("data", (data) => {
      if (this.connection === connection) {
        void this.handleFrame(connection, data);
      }
    });
    connection.on("close", () => this.detach(connection));
    connection.on("error", (err) => {
      if (this.connection === connection && this.isActive) {
        this.dispatchEvent(new CustomEvent("error", { detail: err }));
      }
      this.detach(connection);
    });
    const onOpen = () => {
      if (this.connection !== connection) {
        return;
      }
      this.dispatchEvent(new CustomEvent("connected", { detail: connection }));
      if (this.isCancelled) {
        connection.send(encodeFrame({ case: "cancel", value: {} }));
        return;
      }
      connection.send(
        encodeFrame({ case: "meta", value: { name: this.file.name, size: this.file.size, type: this.file.type } }),
      );
    };
    if (connection.open) {
      onOpen();
    } else {
      connection.on("open", onOpen);
    }
  }

  private detach(connection: TransferConnection) {
    if (this.connection !== connection) {
      return;
    }
    this.connection = undefined;
    if (this.isActive) {
      this.dispatchEvent(new Event("disconnected"));
    }
  }

  private async handleFrame(connection: TransferConnection, data: unknown) {
    const frame = decodeFrame(data);
    switch (frame?.case) {
      case "request":
        return this.sendBlock(connection, frame.value.index, Math.min(frame.value.count, CHUNKS_PER_REQ));
      case "complete":
        this.isCompleted = true;
        this.dispatchEvent(new CustomEvent("completed", { detail: this.file }));
        return this.close();
      case "cancel":
        if (this.isActive) {
          this.isCancelled = true;
          this.dispatchEvent(new Event("cancelled"));
        }
        return this.close();
    }
  }

  private async sendBlock(connection: TransferConnection, index: number, count: number) {
    if (!this.isActive || index >= this.total) {
      return;
    }
    const startedAt = Date.now();
    const end = Math.min(index + count, this.total);
    const block = await this.file.slice(...getByteRange(index, end, this.file.size)).arrayBuffer();
    let chunkIndex = index;
    for (const chunk of slice(block)) {
      if (this.connection !== connection || !this.isActive) {
        return;
      }
      connection.send(encodeFrame({ case: "chunk", value: { index: chunkIndex++, data: chunk } }));
    }
    this.bytesSent = Math.max(this.bytesSent, getByteRange(index, end, this.file.size)[1]);
    this.dispatchEvent(new CustomEvent("progress", { detail: { file: this.file, bytes: this.bytesSent } }));
    this.dispatchEvent(new CustomEvent("transferrate", { detail: getBytesPerSecond(block.byteLength, startedAt, Date.now()) }));
  }

  cancel() {
    if (!this.isActive) {
      return this;
    }
    this.isCancelled = true;
    this.connection?.send(encodeFrame({ case: "cancel", value: {} }));
    this.dispatchEvent(new Event("cancelled"));
    this.close();
    return this;
  }

  close() {
    const connection = this.connection;
    setTimeout(() => connection?.close(), CLOSE_DELAY);
  }
}
