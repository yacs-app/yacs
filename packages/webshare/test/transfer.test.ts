import { afterEach, describe, expect, it, vi } from "vitest";
import type { PeerJSOption } from "peerjs";
import { CHUNKS_PER_REQ, CHUNK_SIZE } from "../src/chunks.js";
import { Receiver } from "../src/receiver.js";
import { Sender } from "../src/sender.js";
import type { IFileMeta, TransferProgress } from "../src/types.js";
import { DataConnection, resetPeers } from "./fake-peerjs.js";

vi.mock("peerjs", () => import("./fake-peerjs.js"));

const peerConfig: PeerJSOption = {};
const BLOCK_SIZE = CHUNK_SIZE * CHUNKS_PER_REQ;

interface Transfer {
  sender: Sender;
  receiver: Receiver;
}

interface CompletedTransfer extends Transfer {
  received: File;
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

async function startTransfer(file: File, id = "share-1"): Promise<Transfer> {
  const sender = new Sender(peerConfig, file, id);
  await once(sender, "open");
  const receiver = new Receiver(peerConfig, id);
  return { sender, receiver };
}

async function transfer(file: File): Promise<CompletedTransfer> {
  const session = await startTransfer(file);
  const [received] = await Promise.all([
    once<CustomEvent<File>>(session.receiver, "completed").then((event) => event.detail),
    once(session.sender, "completed"),
  ]);
  return { ...session, received };
}

async function bytesOf(blob: Blob) {
  return new Uint8Array(await blob.arrayBuffer());
}

function sentChunks(sender: Sender) {
  return (sender.connection as unknown as DataConnection).sent.filter((data) => data instanceof ArrayBuffer) as ArrayBuffer[];
}

afterEach(() => {
  resetPeers();
});

describe("file transfer", () => {
  it("delivers a small file byte-for-byte", async () => {
    const file = makeFile(1000);
    const { received } = await transfer(file);
    expect(received.name).toBe(file.name);
    expect(received.type).toBe(file.type);
    expect(await bytesOf(received)).toEqual(await bytesOf(file));
  });

  it("delivers a file spanning several blocks", async () => {
    const file = makeFile(BLOCK_SIZE * 2 + 12345);
    const { received } = await transfer(file);
    expect(received.size).toBe(file.size);
    expect(await bytesOf(received)).toEqual(await bytesOf(file));
  });

  it("announces the incoming file before any data", async () => {
    const file = makeFile(2048, "notes.txt");
    const { receiver } = await startTransfer(file);
    const { detail } = await once<CustomEvent<IFileMeta>>(receiver, "incoming");
    expect(detail).toEqual({ name: "notes.txt", size: 2048, type: "application/octet-stream" });
  });

  it("reports monotonic progress that ends at the file size on both sides", async () => {
    const file = makeFile(BLOCK_SIZE + 500);
    const session = await startTransfer(file);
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

  it("never sends empty chunks", async () => {
    const { sender } = await transfer(makeFile(CHUNK_SIZE * 3 + 7));
    const chunks = sentChunks(sender);
    expect(chunks.length).toBe(4);
    expect(chunks.every((chunk) => chunk.byteLength > 0)).toBe(true);
  });
});

describe("cancellation", () => {
  it("notifies the receiver when the sender cancels", async () => {
    const { sender, receiver } = await startTransfer(makeFile(BLOCK_SIZE * 3));
    const completed = never(receiver, "completed");
    await once(receiver, "incoming");
    sender.cancel();
    await once(receiver, "cancelled");
    expect(receiver.isCancelled).toBe(true);
    expect(completed).not.toHaveBeenCalled();
  });

  it("notifies the sender when the receiver cancels", async () => {
    const { sender, receiver } = await startTransfer(makeFile(BLOCK_SIZE * 3));
    const completed = never(sender, "completed");
    await once(receiver, "incoming");
    receiver.cancel();
    await once(sender, "cancelled");
    expect(sender.isCancelled).toBe(true);
    expect(completed).not.toHaveBeenCalled();
  });
});

describe("connections", () => {
  it("rejects a second receiver while one is connected", async () => {
    const file = makeFile(BLOCK_SIZE * 2);
    const { receiver } = await startTransfer(file);
    await once(receiver, "connected");
    const intruder = new Receiver(peerConfig, "share-1");
    const intruderConnected = never(intruder, "connected");
    const { detail } = await once<CustomEvent<File>>(receiver, "completed");
    expect(detail.size).toBe(file.size);
    expect(intruderConnected).not.toHaveBeenCalled();
  });

  it("reports an error and retries when the sender is unreachable", async () => {
    vi.useFakeTimers();
    try {
      const receiver = new Receiver(peerConfig, "missing-sender");
      const reconnects = vi.fn();
      receiver.addEventListener("reconnect", reconnects);
      const { detail } = await once<CustomEvent<Error>>(receiver, "error");
      expect(detail.message).toMatch(/missing-sender/);
      expect(reconnects).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1000);
      expect(reconnects).toHaveBeenCalledTimes(1);
      receiver.cancel();
    } finally {
      vi.useRealTimers();
    }
  });
});
