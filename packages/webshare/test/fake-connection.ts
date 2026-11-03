import type { TransferConnection } from "../src/types.js";

type Handler = (...args: never[]) => void;

export class FakeConnection implements TransferConnection {
  remote?: FakeConnection;
  isOpen = false;
  isClosed = false;
  readonly sent: Uint8Array[] = [];
  #handlers = new Map<string, Set<Handler>>();

  constructor(public readonly metadata: unknown = undefined) {}

  get open() {
    return this.isOpen;
  }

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
      (handler as (...values: unknown[]) => void)(...args);
    }
  }

  send(data: Uint8Array) {
    this.sent.push(data);
    const remote = this.remote;
    if (!this.isOpen || !remote?.isOpen) {
      return;
    }
    const payload = data.slice();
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

export function pipe(metadata?: unknown): [FakeConnection, FakeConnection] {
  const local = new FakeConnection(metadata);
  const remote = new FakeConnection(metadata);
  local.remote = remote;
  remote.remote = local;
  queueMicrotask(() => {
    if (local.isClosed || remote.isClosed) {
      return;
    }
    local.isOpen = true;
    remote.isOpen = true;
    remote.emit("open");
    local.emit("open");
  });
  return [local, remote];
}
