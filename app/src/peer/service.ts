import type { DataConnection, MediaConnection, Peer, PeerError } from "peerjs";
import type { AnyEnvelope } from "@yacs/dto/envelope";
import type { IPeerTarget } from "@yacs/dto/peer";
import { decodePeerFrame, encodePeerFrame, type IPeerFrame } from "@yacs/dto/peer";
import { getPeerOptions } from "./options";

const CONNECT_TIMEOUT = 3000;
const CHANNEL_TIMEOUT = 10000;
const OPEN_TIMEOUT = 15000;
const ACK_TIMEOUT = 3000;
const MIN_TRANSFER_RATE = 64 * 1024;
const RECOVERY_DELAYS = [1000, 2000, 5000, 10000, 30000];
const FATAL_ERRORS = new Set(["unavailable-id", "invalid-id", "invalid-key", "ssl-unavailable"]);

export type PeerChannel = "envelope" | "transfer";

export interface ChannelMetadata {
  channel: PeerChannel;
}

export type PeerOpenHandler = (peerId: string) => void;
export type PeerEnvelopeHandler = (envelope: AnyEnvelope, ticket: string, media?: Uint8Array) => Promise<boolean>;
export type DataChannelHandler = (connection: DataConnection) => void;
export type MediaCallHandler = (call: MediaConnection) => void;
export type UnavailableHandler = () => void;

interface PendingAck {
  connection: DataConnection;
  finish(acked: boolean): void;
}

let peer: Peer | undefined;
let creating: Promise<Peer> | undefined;
let recoveryTimer: ReturnType<typeof setTimeout> | undefined;
let recoveryAttempt = 0;
let handleEnvelope: PeerEnvelopeHandler = async () => false;
let handleTransfer: DataChannelHandler = (connection) => connection.close();
let handleMediaCall: MediaCallHandler = (call) => call.close();
const openHandlers = new Set<PeerOpenHandler>();
const unavailableHandlers = new Map<string, Set<UnavailableHandler>>();
const connections = new Map<string, Promise<DataConnection>>();
const acks = new Map<string, PendingAck>();

function ackKey(peerId: string, id: string) {
  return `${peerId}:${id}`;
}

function channelOf(connection: DataConnection): PeerChannel {
  const metadata = connection.metadata as Partial<ChannelMetadata> | undefined;
  return metadata?.channel === "transfer" ? "transfer" : "envelope";
}

function notifyUnavailable(err: PeerError<string>) {
  for (const [peerId, handlers] of unavailableHandlers) {
    if (err.message.includes(peerId)) {
      handlers.forEach((handler) => handler());
    }
  }
}

function resetConnections() {
  for (const ack of acks.values()) {
    ack.finish(false);
  }
  connections.clear();
}

function scheduleRecovery(instance: Peer) {
  if (recoveryTimer || instance !== peer) {
    return;
  }
  const delay = RECOVERY_DELAYS[Math.min(recoveryAttempt, RECOVERY_DELAYS.length - 1)];
  recoveryAttempt++;
  recoveryTimer = setTimeout(() => {
    recoveryTimer = undefined;
    if (instance !== peer) {
      return;
    }
    if (instance.destroyed) {
      replacePeer();
      return;
    }
    if (instance.disconnected) {
      try {
        instance.reconnect();
      } catch {
        replacePeer();
        return;
      }
      scheduleRecovery(instance);
    }
  }, delay);
}

function replacePeer() {
  const previous = peer;
  peer = undefined;
  creating = undefined;
  resetConnections();
  previous?.destroy();
  void ensurePeer().catch((err) => console.warn("Unable to restart peer", err));
}

async function createPeer() {
  const [{ Peer }, options] = await Promise.all([import("peerjs"), getPeerOptions()]);
  const instance = new Peer(options);
  peer = instance;
  instance.on("open", (id) => {
    recoveryAttempt = 0;
    clearTimeout(recoveryTimer);
    recoveryTimer = undefined;
    openHandlers.forEach((handler) => handler(id));
  });
  instance.on("disconnected", () => scheduleRecovery(instance));
  instance.on("close", () => {
    if (instance === peer) {
      scheduleRecovery(instance);
    }
  });
  instance.on("connection", (connection) => {
    if (channelOf(connection) === "transfer") {
      handleTransfer(connection);
      return;
    }
    listen(connection);
    connection.on("open", () => {
      if (!connections.has(connection.peer)) {
        connections.set(connection.peer, Promise.resolve(connection));
      }
    });
  });
  instance.on("call", (call) => handleMediaCall(call));
  instance.on("error", (err) => {
    if (err.type === "peer-unavailable") {
      notifyUnavailable(err);
      return;
    }
    console.warn("Peer error:", err.type);
    if (FATAL_ERRORS.has(err.type) && instance === peer) {
      replacePeer();
      return;
    }
    scheduleRecovery(instance);
  });
  return instance;
}

function ensurePeer() {
  if (peer && !peer.destroyed) {
    return Promise.resolve(peer);
  }
  creating ??= createPeer().finally(() => {
    creating = undefined;
  });
  return creating;
}

function waitOpen(instance: Peer) {
  if (instance.open) {
    return Promise.resolve(instance);
  }
  return new Promise<Peer>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Peer connection is not available")), OPEN_TIMEOUT);
    instance.once("open", () => {
      clearTimeout(timer);
      resolve(instance);
    });
  });
}

export async function startPeer(onOpen: PeerOpenHandler, onEnvelope: PeerEnvelopeHandler) {
  handleEnvelope = onEnvelope;
  openHandlers.add(onOpen);
  const instance = await ensurePeer();
  if (instance.open) {
    onOpen(instance.id);
  }
}

export function wakePeer() {
  const instance = peer;
  if (!instance) {
    void ensurePeer().catch((err) => console.warn("Unable to start peer", err));
    return;
  }
  if (instance.destroyed) {
    replacePeer();
    return;
  }
  if (instance.disconnected) {
    clearTimeout(recoveryTimer);
    recoveryTimer = undefined;
    recoveryAttempt = 0;
    try {
      instance.reconnect();
    } catch {
      replacePeer();
    }
  }
}

export async function getOpenPeer() {
  wakePeer();
  return waitOpen(await ensurePeer());
}

export function getPeerId() {
  return peer?.open ? peer.id : undefined;
}

export function setTransferHandler(handler: DataChannelHandler) {
  handleTransfer = handler;
}

export function setMediaCallHandler(handler: MediaCallHandler) {
  handleMediaCall = handler;
}

export function onPeerUnavailable(peerId: string, handler: UnavailableHandler) {
  const handlers = unavailableHandlers.get(peerId) ?? new Set<UnavailableHandler>();
  handlers.add(handler);
  unavailableHandlers.set(peerId, handlers);
  return () => {
    handlers.delete(handler);
    if (!handlers.size) {
      unavailableHandlers.delete(peerId);
    }
  };
}

export async function callPeer(peerId: string, stream: MediaStream, metadata: Record<string, unknown>) {
  const instance = await getOpenPeer();
  const call = instance.call(peerId, stream, { metadata });
  if (!call) {
    throw new Error("Unable to start the call");
  }
  return call;
}

function openChannel(instance: Peer, peerId: string, metadata: ChannelMetadata, timeout: number) {
  return new Promise<DataConnection>((resolve, reject) => {
    const connection = instance.connect(peerId, { serialization: "binary", reliable: true, metadata });
    const stopWatching = onPeerUnavailable(peerId, () => fail(new Error("Peer is not reachable")));
    const timer = setTimeout(() => fail(new Error("Peer connection timed out")), timeout);
    function fail(err: Error) {
      clearTimeout(timer);
      stopWatching();
      connection.close();
      reject(err);
    }
    connection.on("open", () => {
      clearTimeout(timer);
      stopWatching();
      resolve(connection);
    });
    connection.on("error", (err) => fail(err));
  });
}

export async function connectChannel(peerId: string, metadata: ChannelMetadata) {
  return openChannel(await getOpenPeer(), peerId, metadata, CHANNEL_TIMEOUT);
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
    void handleFrame(connection, data);
  });
  connection.on("close", () => forget(connection));
  connection.on("error", () => forget(connection));
}

function connectEnvelopes(instance: Peer, peerId: string) {
  const existing = connections.get(peerId);
  if (existing) {
    return existing;
  }
  const pending = openChannel(instance, peerId, { channel: "envelope" }, CONNECT_TIMEOUT).then((connection) => {
    listen(connection);
    return connection;
  });
  connections.set(peerId, pending);
  pending.catch(() => connections.delete(peerId));
  return pending;
}

function ackTimeout(media?: Uint8Array) {
  return ACK_TIMEOUT + ((media?.byteLength ?? 0) / MIN_TRANSFER_RATE) * 1000;
}

function send(connection: DataConnection, frame: IPeerFrame) {
  connection.send(encodePeerFrame(frame));
}

export async function sendToPeer({ peerId, ticket }: IPeerTarget, envelope: AnyEnvelope, media?: Uint8Array) {
  const instance = peer;
  if (!instance?.open) {
    return false;
  }
  let connection: DataConnection;
  try {
    connection = await connectEnvelopes(instance, peerId);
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
      send(connection, { kind: "envelope", envelope, ticket, media });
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

async function handleFrame(connection: DataConnection, data: unknown) {
  let frame: IPeerFrame;
  try {
    frame = decodePeerFrame(data);
  } catch (err) {
    console.warn("Dropping malformed peer frame", err);
    return;
  }
  if (frame.kind === "ack") {
    acks.get(ackKey(connection.peer, frame.id))?.finish(true);
    return;
  }
  try {
    if (await handleEnvelope(frame.envelope, frame.ticket, frame.media)) {
      send(connection, { kind: "ack", id: frame.envelope.id });
    }
  } catch (err) {
    console.warn("Unable to handle peer envelope", err);
  }
}
