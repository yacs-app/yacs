import type { DataConnection, Peer } from "peerjs";
import type { IEnvelope, IPeerTarget } from "@yacs/dto/events";
import { getPeerOptions } from "./options";

const CONNECT_TIMEOUT = 3000;
const ACK_TIMEOUT = 3000;
const MIN_TRANSFER_RATE = 64 * 1024;

interface EnvelopeFrame {
  type: "envelope";
  envelope: IEnvelope;
  ticket: string;
  media?: ArrayBuffer | ArrayBufferView | null;
}

interface AckFrame {
  type: "ack";
  id: string;
}

type PeerFrame = EnvelopeFrame | AckFrame;

export type PeerOpenHandler = (peerId: string) => void;
export type PeerEnvelopeHandler = (envelope: IEnvelope, ticket: string, media?: ArrayBuffer) => Promise<boolean>;

interface PendingAck {
  connection: DataConnection;
  finish(acked: boolean): void;
}

let peer: Peer | undefined;
let handleEnvelope: PeerEnvelopeHandler = async () => false;
const connections = new Map<string, Promise<DataConnection>>();
const acks = new Map<string, PendingAck>();

function ackKey(peerId: string, id: string) {
  return `${peerId}:${id}`;
}

function toArrayBuffer(data: unknown) {
  if (data instanceof ArrayBuffer) {
    return data;
  }
  if (ArrayBuffer.isView(data)) {
    return new Uint8Array(data.buffer, data.byteOffset, data.byteLength).slice().buffer;
  }
  return undefined;
}

export async function startPeer(onOpen: PeerOpenHandler, onEnvelope: PeerEnvelopeHandler) {
  if (peer) {
    return;
  }
  handleEnvelope = onEnvelope;
  const [{ Peer }, options] = await Promise.all([import("peerjs"), getPeerOptions()]);
  const instance = new Peer(options);
  peer = instance;
  instance.on("open", onOpen);
  instance.on("disconnected", () => {
    if (!instance.destroyed) {
      instance.reconnect();
    }
  });
  instance.on("connection", (connection) => {
    listen(connection);
    connection.on("open", () => {
      if (!connections.has(connection.peer)) {
        connections.set(connection.peer, Promise.resolve(connection));
      }
    });
  });
  instance.on("error", (err) => {
    console.warn("Peer error:", err.type);
  });
}

export function getPeerId() {
  return peer?.open ? peer.id : undefined;
}

function forget(connection: DataConnection) {
  for (const ack of acks.values()) {
    if (ack.connection === connection) {
      ack.finish(false);
    }
  }
  const pending = connections.get(connection.peer);
  pending?.then(
    (current) => {
      if (current === connection && connections.get(connection.peer) === pending) {
        connections.delete(connection.peer);
      }
    },
    () => undefined,
  );
}

function listen(connection: DataConnection) {
  connection.on("data", (data) => {
    void handleFrame(connection, data as PeerFrame);
  });
  connection.on("close", () => forget(connection));
  connection.on("error", () => forget(connection));
}

function connect(instance: Peer, peerId: string) {
  const existing = connections.get(peerId);
  if (existing) {
    return existing;
  }
  const pending = new Promise<DataConnection>((resolve, reject) => {
    const connection = instance.connect(peerId, { serialization: "binary", reliable: true });
    const timer = setTimeout(() => {
      connection.close();
      reject(new Error("Peer connection timed out"));
    }, CONNECT_TIMEOUT);
    connection.on("open", () => {
      clearTimeout(timer);
      resolve(connection);
    });
    connection.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    listen(connection);
  });
  connections.set(peerId, pending);
  pending.catch(() => connections.delete(peerId));
  return pending;
}

function ackTimeout(media?: ArrayBuffer) {
  return ACK_TIMEOUT + ((media?.byteLength ?? 0) / MIN_TRANSFER_RATE) * 1000;
}

async function connectFor(instance: Peer, peerId: string, media?: ArrayBuffer) {
  const connection = await connect(instance, peerId);
  if (!media || connection.serialization === "binary") {
    return connection;
  }
  connections.delete(peerId);
  connection.close();
  return connect(instance, peerId);
}

export async function sendToPeer({ peerId, ticket }: IPeerTarget, envelope: IEnvelope, media?: ArrayBuffer) {
  if (!peer?.open) {
    return false;
  }
  let connection: DataConnection;
  try {
    connection = await connectFor(peer, peerId, media);
  } catch {
    return false;
  }
  const key = ackKey(peerId, envelope.id);
  const acked = await new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => finish(false), ackTimeout(media));
    function finish(result: boolean) {
      clearTimeout(timer);
      acks.delete(key);
      resolve(result);
    }
    acks.set(key, { connection, finish });
    try {
      connection.send({ type: "envelope", envelope, ticket, media } satisfies PeerFrame);
    } catch {
      finish(false);
    }
  });
  if (!acked) {
    connections.delete(peerId);
    connection.close();
  }
  return acked;
}

async function handleFrame(connection: DataConnection, frame: PeerFrame) {
  if (frame?.type === "ack") {
    acks.get(ackKey(connection.peer, frame.id))?.finish(true);
    return;
  }
  if (frame?.type !== "envelope") {
    return;
  }
  try {
    const media = toArrayBuffer(frame.media);
    if (typeof frame.ticket === "string" && (await handleEnvelope(frame.envelope, frame.ticket, media))) {
      connection.send({ type: "ack", id: frame.envelope.id } satisfies PeerFrame);
    }
  } catch (err) {
    console.warn("Unable to handle peer envelope", err);
  }
}
