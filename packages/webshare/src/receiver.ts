import { DataConnection, PeerJSOption, Peer } from "peerjs";
import { EventTypes, FileEvent, IFileMeta, type TransferProgress } from "./types.js";
import { sleep } from "@yacs/utils/time";

const RECONNECT_DELAY = 1000;
import { getBytesPerSecond, getTotal, isLastInBlock } from "./chunks.js";

export interface ReceiverEventMap {
  open: CustomEvent<string>;
  close: Event;
  disconnected: Event;
  connected: CustomEvent<DataConnection>;
  error: CustomEvent<Error>;
  reconnect: Event;
  transferrate: CustomEvent<number>;
  incoming: CustomEvent<IFileMeta>;
  progress: CustomEvent<TransferProgress<IFileMeta>>;
  completed: CustomEvent<File>;
  cancelled: Event;
}

export interface ReceiverOptions {
  metadata?(): Promise<unknown>;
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

export class Receiver extends EventTarget {
  public peer?: Peer;

  connection?: DataConnection;

  receiver?: any;

  meta?: IFileMeta;

  data: Array<ArrayBuffer> = [];

  bytesReceived = 0;

  currentIndex = 0;

  currentTime = 0;

  public isCompleted = false;

  public isCancelled = false;

  chunks?: number;

  constructor(
    public peerConfig: PeerJSOption,
    public readonly id: string,
    private readonly options: ReceiverOptions = {},
  ) {
    super();
    this.open();
  }

  open() {
    const peer = new Peer(this.peerConfig);
    this.peer = peer;
    peer.on("open", (id) => {
      this.dispatchEvent(new CustomEvent("open", { detail: id }));
      void this.connect();
    });
    peer.on("close", () => {
      this.dispatchEvent(new Event("close"));
    });
    peer.on("disconnected", () => {
      peer.reconnect();
    });
    peer.on("error", (err) => this.fail(err));
  }

  private async connect() {
    let metadata: unknown;
    try {
      metadata = await this.options.metadata?.();
    } catch (err) {
      this.fail(err instanceof Error ? err : new Error(String(err)));
      return;
    }
    if (!this.isActive) {
      return;
    }
    const connection = this.peer!.connect(this.id, {
      reliable: true,
      serialization: "binary",
      metadata,
    });
    this.connection = connection;
    connection.on("open", () => {
      this.dispatchEvent(new CustomEvent("connected", { detail: this.connection }));
      this.connected(connection);
    });
    connection.on("error", (err) => this.retry(err));
    connection.on("close", () => {
      if (this.isActive) {
        this.dispatchEvent(new Event("cancelled"));
      } else {
        this.dispatchEvent(new Event("close"));
      }
    });
  }

  private fail(err: Error) {
    if (!this.isActive) {
      return;
    }
    this.isCancelled = true;
    this.dispatchEvent(new Event("cancelled"));
    this.dispatchEvent(new CustomEvent("error", { detail: err }));
    this.close();
  }

  private retry(err: Error) {
    if (!this.isActive) {
      return;
    }
    this.dispatchEvent(new CustomEvent("error", { detail: err }));
    sleep(RECONNECT_DELAY).then(() => {
      if (this.isActive) {
        this.dispatchEvent(new Event("reconnect"));
        void this.connect();
      }
    });
  }

  get isActive() {
    return !this.isCompleted && !this.isCancelled;
  }

  private handleData = (data: ArrayBuffer | string) => {
    if (this.isCancelled) {
      return;
    }
    if (this.isCompleted) {
      return;
    }
    if (data instanceof ArrayBuffer) {
      this.currentIndex++;
      this.bytesReceived += data.byteLength;
      this.data.push(data);
      this.dispatchEvent(new CustomEvent("progress", { detail: { file: this.meta, bytes: this.bytesReceived } }));
      if (this.chunks === this.currentIndex) {
        this.connection?.send(EventTypes.COMPLETED);
        return this.handleCompleted();
      }
      if (isLastInBlock(this.chunks!, this.currentIndex)) {
        this.transferRate(data.byteLength);
        this.connection?.send(this.currentIndex);
      }
      return;
    }
    const response = JSON.parse(data) as FileEvent;
    if (response.type === EventTypes.START) {
      this.dispatchEvent(new CustomEvent("incoming", { detail: response.meta }));
      this.meta = response.meta;
      this.chunks = getTotal(response.meta.size);
      if (this.chunks === 0) {
        this.connection?.send(EventTypes.COMPLETED);
        return this.handleCompleted();
      }
      this.connection?.send(this.currentIndex);
    }

    if (response.type === EventTypes.CANCEL) {
      this.isCancelled = true;
      this.dispatchEvent(new Event("cancelled"));
      this.close();
    }
  };

  transferRate(bytes: number) {
    const time = new Date().getTime();
    if (!this.currentTime) {
      this.currentTime = time;
      return;
    }
    const rate = getBytesPerSecond(this.currentTime, time);
    this.currentTime = time;
    this.dispatchEvent(new CustomEvent("transferrate", { detail: rate }));
  }

  connected(connection: DataConnection) {
    connection.on<any>("data", this.handleData);
  }

  handleCompleted() {
    this.isCompleted = true;
    this.dispatchEvent(new CustomEvent("completed", { detail: new File(this.data, this.meta!.name, { type: this.meta!.type }) }));
    this.data = [];
    this.close();
  }

  cancel() {
    this.isCancelled = true;
    this.connection?.send(EventTypes.CANCEL);
    sleep(1000).then(() => {
      this.close();
    });
    return this;
  }

  close() {
    this.connection?.close();
    sleep(1000).then(() => {
      this.peer!.destroy();
    });
  }

  download(file: File) {
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.setAttribute("download", file.name);
    a.click();
    a.remove();
  }
}
