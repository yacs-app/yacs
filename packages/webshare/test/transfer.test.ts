import { afterEach, describe, expect, it, vi } from "vitest";
import { CHUNKS_PER_REQ, CHUNK_SIZE } from "../src/chunks.js";
import { decodeFrame } from "../src/frames.js";
import { Receiver, type ReceiverOptions } from "../src/receiver.js";
import { Sender } from "../src/sender.js";
import { type IFileMeta, type TransferProgress, TransferRejected } from "../src/types.js";
import { type FakeConnection, pipe } from "./fake-connection.js";

const BLOCK_SIZE = CHUNK_SIZE * CHUNKS_PER_REQ;
const FAST_RETRY: ReceiverOptions = { retryDelays: [10] };

interface Transfer {
  sender: Sender;
  receiver: Receiver;
  connections: FakeConnection[];
}

function once<T extends Event = Event>(target: EventTarget, type: string) {
  return new Promise<T>((resolve) => target.addEventListener(type, (event) => resolve(event as T), { once: true }));
}

function never(target: EventTarget, type: string) {
  const listener = vi.fn();
  target.addEventListener(type, listener);
  return listener;
}

function makeFile(size: number, name = "holiday.bin") {
  const bytes = new Uint8Array(size);
  for (let i = 0; i < size; i++) {
    bytes[i] = i % 251;
  }
  return new File([bytes], name, { type: "application/octet-stream" });
}

function connector(sender: Sender, connections: FakeConnection[] = [], metadata?: unknown) {
  return async () => {
    const [local, remote] = pipe(metadata);
    connections.push(local);
    void sender.accept(remote);
    return local;
  };
}

function startTransfer(file: File, options: ReceiverOptions = FAST_RETRY): Transfer {
  const sender = new Sender(file, "share-1");
  const connections: FakeConnection[] = [];
  const receiver = new Receiver(connector(sender, connections), "share-1", options);
  return { sender, receiver, connections };
}

async function transfer(file: File) {
  const session = startTransfer(file);
  const [received] = await Promise.all([
    once<CustomEvent<File>>(session.receiver, "completed").then((event) => event.detail),
    once(session.sender, "completed"),
  ]);
  return { ...session, received };
}

async function bytesOf(blob: Blob) {
  return new Uint8Array(await blob.arrayBuffer());
}

// `toEqual` walks typed arrays element by element and takes seconds on multi-megabyte files,
// enough to blow the test timeout on slower CI runners. Compare in a plain loop instead.
async function expectSameBytes(actual: Blob, expected: Blob) {
  const [a, b] = await Promise.all([bytesOf(actual), bytesOf(expected)]);
  expect(a.byteLength).toBe(b.byteLength);
  let mismatch = -1;
  for (let i = 0; i < a.byteLength; i++) {
    if (a[i] !== b[i]) {
      mismatch = i;
      break;
    }
  }
  expect(mismatch, "index of the first differing byte").toBe(-1);
}

function sentChunks(connections: FakeConnection[]) {
  return connections.flatMap((connection) =>
    (connection.remote?.sent ?? []).flatMap((data) => {
      const frame = decodeFrame(data);
      return frame?.case === "chunk" ? [frame.value] : [];
    }),
  );
}

afterEach(() => {
  vi.useRealTimers();
});

describe("file transfer", () => {
  it("delivers a small file byte-for-byte", async () => {
    const file = makeFile(1024 * 3 + 17);
    const { received } = await transfer(file);
    expect(received.name).toBe(file.name);
    await expectSameBytes(received, file);
  });

  it("delivers a file spanning several blocks", async () => {
    const file = makeFile(BLOCK_SIZE * 2 + 12345);
    const { received } = await transfer(file);
    expect(received.size).toBe(file.size);
    await expectSameBytes(received, file);
  });

  it("announces the incoming file before any data", async () => {
    const { receiver } = startTransfer(makeFile(2048, "notes.txt"));
    const { detail } = await once<CustomEvent<IFileMeta>>(receiver, "incoming");
    expect(detail).toEqual({ name: "notes.txt", size: 2048, type: "application/octet-stream" });
  });

  it("reports monotonic progress that ends at the file size on both sides", async () => {
    const file = makeFile(BLOCK_SIZE + 500);
    const session = startTransfer(file);
    const senderProgress: number[] = [];
    const receiverProgress: number[] = [];
    session.sender.addEventListener("progress", ({ detail }) => senderProgress.push(detail.bytes));
    session.receiver.addEventListener("progress", ({ detail }: CustomEvent<TransferProgress<IFileMeta>>) =>
      receiverProgress.push(detail.bytes),
    );
    await once(session.receiver, "completed");
    for (const progress of [senderProgress, receiverProgress]) {
      expect(progress).toEqual([...progress].sort((a, b) => a - b));
      expect(progress.at(-1)).toBe(file.size);
    }
  });

  it("completes an empty file", async () => {
    const { received } = await transfer(makeFile(0, "empty.txt"));
    expect(received.size).toBe(0);
    expect(received.name).toBe("empty.txt");
  });

  it("sends every chunk exactly once with its index and never an empty one", async () => {
    const { connections } = await transfer(makeFile(CHUNK_SIZE * 3 + 7));
    const chunks = sentChunks(connections);
    expect(chunks.map((chunk) => chunk.index)).toEqual([0, 1, 2, 3]);
    expect(chunks.every((chunk) => chunk.data.byteLength > 0)).toBe(true);
  });
});

describe("resume", () => {
  it("continues from the last received chunk after the connection drops", async () => {
    const file = makeFile(BLOCK_SIZE * 3 + 999);
    const session = startTransfer(file);
    const progress = (event: Event) => {
      const { detail } = event as CustomEvent<TransferProgress<IFileMeta>>;
      if (detail.bytes >= BLOCK_SIZE + CHUNK_SIZE * 5) {
        session.receiver.removeEventListener("progress", progress);
        session.connections[0].close();
      }
    };
    session.receiver.addEventListener("progress", progress);
    const reconnected = once(session.receiver, "reconnect");
    const { detail: received } = await once<CustomEvent<File>>(session.receiver, "completed");
    await reconnected;
    expect(session.connections.length).toBe(2);
    await expectSameBytes(received, file);
    const resumedFrom = sentChunks(session.connections.slice(1))[0].index;
    expect(resumedFrom).toBeGreaterThanOrEqual(CHUNKS_PER_REQ + 5);
  });

  it("reconnects when the sender goes silent", async () => {
    vi.useFakeTimers();
    const file = makeFile(BLOCK_SIZE * 2);
    const sender = new Sender(file, "share-1");
    const connections: FakeConnection[] = [];
    let silent = true;
    const receiver = new Receiver(
      async () => {
        const [local, remote] = pipe();
        connections.push(local);
        if (!silent) {
          void sender.accept(remote);
        }
        return local;
      },
      "share-1",
      { retryDelays: [10], stallTimeout: 1000 },
    );
    const completed = once<CustomEvent<File>>(receiver, "completed");
    await vi.advanceTimersByTimeAsync(0);
    silent = false;
    await vi.advanceTimersByTimeAsync(1100);
    vi.useRealTimers();
    const { detail } = await completed;
    expect(connections.length).toBe(2);
    await expectSameBytes(detail, file);
  });
});

describe("cancellation", () => {
  it("notifies the receiver when the sender cancels", async () => {
    const { sender, receiver } = startTransfer(makeFile(BLOCK_SIZE * 3));
    const completed = never(receiver, "completed");
    await once(receiver, "incoming");
    sender.cancel();
    await once(receiver, "cancelled");
    expect(receiver.isCancelled).toBe(true);
    expect(completed).not.toHaveBeenCalled();
  });

  it("notifies the sender when the receiver cancels", async () => {
    const { sender, receiver } = startTransfer(makeFile(BLOCK_SIZE * 3));
    const completed = never(sender, "completed");
    await once(receiver, "incoming");
    receiver.cancel();
    await once(sender, "cancelled");
    expect(sender.isCancelled).toBe(true);
    expect(completed).not.toHaveBeenCalled();
  });
});

describe("connections", () => {
  it("rejects a different receiver while one is connected", async () => {
    const file = makeFile(BLOCK_SIZE * 2);
    const sender = new Sender(file, "share-1", { authorize: async (metadata) => String(metadata) });
    const receiver = new Receiver(connector(sender, [], "device-a"), "share-1", FAST_RETRY);
    await once(receiver, "connected");
    const intruder = new Receiver(connector(sender, [], "device-b"), "share-1", FAST_RETRY);
    const intruderIncoming = never(intruder, "incoming");
    const { detail } = await once<CustomEvent<File>>(receiver, "completed");
    intruder.cancel();
    expect(detail.size).toBe(file.size);
    expect(intruderIncoming).not.toHaveBeenCalled();
  });

  it("lets the same receiver take over a connection the sender still thinks is open", async () => {
    const file = makeFile(BLOCK_SIZE * 3);
    const sender = new Sender(file, "share-1", { authorize: async (metadata) => String(metadata) });
    const connections: FakeConnection[] = [];
    let stuck = true;
    const receiver = new Receiver(
      async () => {
        const [local, remote] = pipe("device-a");
        connections.push(local);
        void sender.accept(remote);
        if (stuck && connections.length === 1) {
          remote.on("data", () => {
            if (stuck) {
              stuck = false;
              local.isOpen = false;
              local.emit("close");
            }
          });
        }
        return local;
      },
      "share-1",
      FAST_RETRY,
    );
    const { detail } = await once<CustomEvent<File>>(receiver, "completed");
    expect(connections.length).toBe(2);
    await expectSameBytes(detail, file);
  });

  it("retries while the sender is unreachable", async () => {
    vi.useFakeTimers();
    const receiver = new Receiver(
      async () => {
        throw new Error("Waiting for the sender");
      },
      "share-1",
      { retryDelays: [100] },
    );
    const reconnects = vi.fn();
    receiver.addEventListener("reconnect", reconnects);
    await vi.advanceTimersByTimeAsync(350);
    expect(reconnects.mock.calls.length).toBeGreaterThanOrEqual(3);
    expect(receiver.isActive).toBe(true);
    receiver.cancel();
  });

  it("gives up after the configured time", async () => {
    vi.useFakeTimers();
    const receiver = new Receiver(
      async () => {
        throw new Error("Waiting for the sender");
      },
      "share-1",
      { retryDelays: [100], giveUpAfter: 1000 },
    );
    const cancelled = once(receiver, "cancelled");
    await vi.advanceTimersByTimeAsync(1200);
    await cancelled;
    expect(receiver.isCancelled).toBe(true);
  });

  it("forwards connection metadata to authorize", async () => {
    const authorize = vi.fn().mockResolvedValue("device-a");
    const file = makeFile(4096);
    const sender = new Sender(file, "share-1", { authorize });
    const receiver = new Receiver(connector(sender, [], "ticket-1"), "share-1", FAST_RETRY);
    const { detail } = await once<CustomEvent<File>>(receiver, "completed");
    expect(authorize).toHaveBeenCalledWith("ticket-1");
    await expectSameBytes(detail, file);
  });

  it("closes connections the sender does not authorize", async () => {
    const sender = new Sender(makeFile(2048), "share-1", { authorize: async () => null });
    const senderConnected = never(sender, "connected");
    const receiver = new Receiver(connector(sender, [], "forged"), "share-1", { retryDelays: [5], giveUpAfter: 50 });
    const incoming = never(receiver, "incoming");
    await once(receiver, "cancelled");
    expect(senderConnected).not.toHaveBeenCalled();
    expect(incoming).not.toHaveBeenCalled();
  });

  it("treats a failing authorize as a rejection", async () => {
    const sender = new Sender(makeFile(2048), "share-1", {
      authorize: async () => {
        throw new Error("server unavailable");
      },
    });
    const senderConnected = never(sender, "connected");
    const receiver = new Receiver(connector(sender, [], "ticket-1"), "share-1", { retryDelays: [5], giveUpAfter: 50 });
    await once(receiver, "cancelled");
    expect(senderConnected).not.toHaveBeenCalled();
  });

  it("cancels without retrying when the transfer is rejected", async () => {
    vi.useFakeTimers();
    const connect = vi.fn().mockRejectedValue(new TransferRejected("Invalid transfer"));
    const receiver = new Receiver(connect, "share-1");
    const reconnects = never(receiver, "reconnect");
    const [{ detail }] = await Promise.all([once<CustomEvent<Error>>(receiver, "error"), once(receiver, "cancelled")]);
    expect(detail.message).toBe("Invalid transfer");
    await vi.advanceTimersByTimeAsync(5000);
    expect(connect).toHaveBeenCalledTimes(1);
    expect(reconnects).not.toHaveBeenCalled();
    expect(receiver.isCancelled).toBe(true);
  });
});
