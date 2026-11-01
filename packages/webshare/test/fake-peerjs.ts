type Handler = (...args: any[]) => void;

class FakeEmitter {
  #handlers = new Map<string, Set<Handler>>();

  on(event: string, handler: Handler) {
    let handlers = this.#handlers.get(event);
    if (!handlers) {
      handlers = new Set();
      this.#handlers.set(event, handlers);
    }
    handlers.add(handler);
    return this;
  }

  emit(event: string, ...args: unknown[]) {
    for (const handler of [...(this.#handlers.get(event) ?? [])]) {
      handler(...args);
    }
  }
}

interface ConnectOptions {
  metadata?: unknown;
}

const peers = new Map<string, Peer>();
let nextPeerId = 0;

function copy(data: unknown) {
  return data instanceof ArrayBuffer ? data.slice(0) : data;
}

export class DataConnection extends FakeEmitter {
  remote?: DataConnection;
  isOpen = false;
  isClosed = false;
  readonly sent: unknown[] = [];

  constructor(
    public readonly peer: string,
    public readonly metadata?: unknown,
  ) {
    super();
  }

  get open() {
    return this.isOpen;
  }

  send(data: unknown) {
    this.sent.push(data);
    const remote = this.remote;
    if (!this.isOpen || !remote?.isOpen) {
      return;
    }
    const payload = copy(data);
    queueMicrotask(() => remote.emit("data", payload));
  }

  close() {
    if (this.isClosed) {
      return;
    }
    this.isClosed = true;
    this.isOpen = false;
    queueMicrotask(() => this.emit("close"));
    this.remote?.close();
  }
}

export class Peer extends FakeEmitter {
  readonly id: string;
  destroyed = false;

  constructor(id?: string | object) {
    super();
    this.id = typeof id === "string" ? id : `peer-${++nextPeerId}`;
    if (peers.has(this.id)) {
      queueMicrotask(() => this.emit("error", new Error(`ID "${this.id}" is taken`)));
      return;
    }
    peers.set(this.id, this);
    queueMicrotask(() => this.emit("open", this.id));
  }

  connect(id: string, options: ConnectOptions = {}) {
    const local = new DataConnection(id, options.metadata);
    queueMicrotask(() => {
      const target = peers.get(id);
      if (!target || target.destroyed) {
        local.emit("error", new Error(`Could not connect to peer ${id}`));
        return;
      }
      const remote = new DataConnection(this.id, options.metadata);
      local.remote = remote;
      remote.remote = local;
      target.emit("connection", remote);
      queueMicrotask(() => {
        if (local.isClosed || remote.isClosed) {
          return;
        }
        local.isOpen = true;
        remote.isOpen = true;
        remote.emit("open");
        local.emit("open");
      });
    });
    return local;
  }

  reconnect() {}

  destroy() {
    this.destroyed = true;
    peers.delete(this.id);
  }
}

export function resetPeers() {
  peers.clear();
  nextPeerId = 0;
}
