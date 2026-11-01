import { DataConnection, PeerJSOption, Peer } from "peerjs";
import { EventTypes, ReceiverEvent, type TransferProgress } from "./types.js";
import { sleep } from "@yacs/utils/time";

import { getBlock, getBytesPerSecond, getTotal, slice } from "./chunks.js";

export interface SenderEventMap {
  open: CustomEvent<string>;
  close: Event;
  disconnected: Event;
  connected: CustomEvent<DataConnection>;
  error: CustomEvent<Error>;
  transferrate: CustomEvent<number>;
  progress: CustomEvent<TransferProgress<File>>;
  completed: CustomEvent<File>;
  cancelled: Event;
}

export interface SenderOptions {
  authorize?(metadata: unknown): Promise<boolean>;
}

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

export class Sender extends EventTarget {
  peer: Peer;

  connection?: DataConnection;

  public isConnected = false;

  currentTime = 0;

  isCompleted = false;

  isCancelled = false;

  chunks: number;

  bytesSent = 0;

  constructor(
    public readonly peerConfig: PeerJSOption,
    private readonly file: File,
    public readonly id?: string,
    private readonly options: SenderOptions = {},
  ) {
    super();
    this.chunks = getTotal(file.size);
    const peer = new Peer(id!, peerConfig);
    this.peer = peer;
    peer.on("close", () => {
      this.dispatchEvent(new Event("close"));
    });

    peer.on("error", (err) => {
      if (this.isActive) {
        this.dispatchEvent(new CustomEvent("error", { detail: err }));
      }
    });

    peer.on("disconnected", () => {
      peer.reconnect();
    });

    peer.on("open", (id) => {
      this.dispatchEvent(new CustomEvent("open", { detail: id }));
    });

    peer.on("connection", (connection) => {
      void this.accept(connection);
    });
  }

  get isActive() {
    return !this.isCancelled && !this.isCompleted;
  }

  private async accept(connection: DataConnection) {
    if (this.isConnected || !(await this.isAuthorized(connection.metadata)) || this.isConnected) {
      connection.close();
      return;
    }
    this.handleConnection(connection);
  }

  private async isAuthorized(metadata: unknown) {
    if (!this.options.authorize) {
      return true;
    }
    try {
      return await this.options.authorize(metadata);
    } catch {
      return false;
    }
  }

  handleConnection(connection: DataConnection) {
    this.connection = connection;
    const onOpen = () => {
      this.isConnected = true;
      this.dispatchEvent(new CustomEvent("connected", { detail: connection }));
      this.connected();
    };
    connection.on("open", onOpen);
    if (connection.open) {
      onOpen();
    }

    connection.on("close", () => {
      this.isConnected = false;
      this.dispatchEvent(new Event("disconnected"));
      sleep(1000).then(() => {
        this.peer.destroy();
      });
    });

    connection.on("error", (err) => {
      this.isConnected = false;
      if (this.isActive) {
        this.dispatchEvent(new CustomEvent("error", { detail: err }));
      }
    });
  }

  connected() {
    this.connection?.on<any>("data", this.handleData);
    if (this.isCancelled) {
      this.connection?.send(
        JSON.stringify({
          type: EventTypes.CANCEL,
        }),
      );
      return;
    }
    this.connection?.send(
      JSON.stringify({
        type: EventTypes.START,
        meta: {
          name: this.file.name,
          size: this.file.size,
          type: this.file.type,
        },
      }),
    );
  }

  handleData = (data: ReceiverEvent) => {
    data = Number(data);
    if (data === EventTypes.CANCEL) {
      this.isCancelled = true;
      this.dispatchEvent(new Event("cancelled"));
      return;
    }
    if (data === EventTypes.COMPLETED) {
      return this.handleSent();
    }
    if (data >= 0) {
      this.sendChunks(data as number);
    }
  };

  async sendChunks(index: number) {
    const time = new Date().getTime();
    if (this.currentTime) {
      this.dispatchEvent(new CustomEvent("transferrate", { detail: getBytesPerSecond(this.currentTime, time) }));
    }
    this.currentTime = time;
    const block = await this.getChunks(...getBlock(index));
    for (const chunks of slice(block)) {
      this.connection!.send(chunks);
    }
    this.bytesSent += block.byteLength;
    this.dispatchEvent(new CustomEvent("progress", { detail: { file: this.file, bytes: this.bytesSent } }));
  }

  handleSent() {
    this.dispatchEvent(new CustomEvent("completed", { detail: this.file }));
  }

  getChunks(from: number, to: number) {
    return this.file.slice(from, Math.min(to, this.file.size)).arrayBuffer();
  }

  cancel() {
    this.isCancelled = true;
    if (this.connection) {
      this.connection.send(
        JSON.stringify({
          type: EventTypes.CANCEL,
        }),
      );
    } else {
      this.close();
    }
    this.dispatchEvent(new Event("cancelled"));
    return this;
  }

  close() {
    sleep(1000).then(() => {
      this.peer.destroy();
    });
  }
}
