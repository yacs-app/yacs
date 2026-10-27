import type { DataConnection, Peer } from "peerjs";
import type { IEnvelope, IPeerTarget } from "@yacs/dto/events";
import { getPeerOptions } from "./peer-options";

const CONNECT_TIMEOUT = 3000;
const ACK_TIMEOUT = 3000;

interface EnvelopeFrame {
  type: "envelope";
  envelope: IEnvelope;
  ticket: string;
}

interface AckFrame {
  type: "ack";
  id: string;
}

type PeerFrame = EnvelopeFrame | AckFrame;

export type PeerOpenHandler = (peerId: string) => void;
export type PeerEnvelopeHandler = (envelope: IEnvelope, ticket: string) => Promise<boolean>;

let peer: Peer | undefined;
let handleEnvelope: PeerEnvelopeHandler = async () => false;
const connections = new Map<string, Promise<DataConnection>>();
const acks = new Map<string, () => void>();

function ackKey(peerId: string, id: string) {
  return `${peerId}:${id}`;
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

function listen(connection: DataConnection) {
  connection.on("data", (data) => {
    void handleFrame(connection, data as PeerFrame);
  });
  connection.on("close", () => {
    connections.delete(connection.peer);
  });
  connection.on("error", () => {
    connections.delete(connection.peer);
  });
}

function connect(instance: Peer, peerId: string) {
  const existing = connections.get(peerId);
  if (existing) {
    return existing;
  }
  const pending = new Promise<DataConnection>((resolve, reject) => {
    const connection = instance.connect(peerId, { serialization: "json", reliable: true });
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

export async function sendToPeer({ peerId, ticket }: IPeerTarget, envelope: IEnvelope) {
  if (!peer?.open) {
    return false;
  }
  let connection: DataConnection;
  try {
    connection = await connect(peer, peerId);
  } catch {
    return false;
  }
  const key = ackKey(peerId, envelope.id);
  const acked = await new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => finish(false), ACK_TIMEOUT);
    function finish(result: boolean) {
      clearTimeout(timer);
      acks.delete(key);
      resolve(result);
    }
    acks.set(key, () => finish(true));
    try {
      connection.send({ type: "envelope", envelope, ticket } satisfies PeerFrame);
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
    acks.get(ackKey(connection.peer, frame.id))?.();
    return;
  }
  if (frame?.type !== "envelope") {
    return;
  }
  try {
    if (typeof frame.ticket === "string" && (await handleEnvelope(frame.envelope, frame.ticket))) {
      connection.send({ type: "ack", id: frame.envelope.id } satisfies PeerFrame);
    }
  } catch (err) {
    console.warn("Unable to handle peer envelope", err);
  }
}
