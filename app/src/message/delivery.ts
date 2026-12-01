import type { Socket } from "socket.io-client";
import {
  decodeEnvelope,
  decodeEnvelopeBatch,
  encodeEnvelopeAck,
  encodeEnvelopeSend,
  type AnyEnvelope,
  type DeleteEnvelope,
  type IEnvelopeMessage,
  type MessageEnvelope,
  type StatusEnvelope,
} from "@yacs/dto/envelope";
import { EnvelopeEvent, PeerEvent } from "@yacs/dto/events";
import { decodePeerList, type IPeerIdentity, type IPeerList } from "@yacs/dto/peer";
import {
  decodeResult,
  encodeRequest,
  isRequestError,
  type BinaryRequestEvent,
  type RequestEvent,
  type RequestPayload,
  type RequestResult,
} from "@yacs/dto/requests";
import { auth } from "src/app/service";
import { store } from "src/store";
import { objectId } from "@yacs/utils/mongodb";
import * as db from "src/db/message-db";
import { saveLocalMedia } from "src/db/media-store";
import { getClientConfig } from "src/client-config";
import { getPeerId, sendToPeer, startPeer, wakePeer } from "src/peer/service";
import { conversationActions } from "src/conversation/redux/conversation-slice";
import { messageActions } from "./redux/message-slice";
import { type IMessage, MessageStatus } from "./types";
import { syncHistory } from "./history";
import { setTransport } from "./transport";
import { FLUSH_OUTBOX, requestOutboxSync } from "src/outbox-sync";

const REQUEST_TIMEOUT = 10000;
const STATUS_DEBOUNCE = 300;
const RESOLVED_TICKET_LIMIT = 200;
const RETRY_DELAYS = [2000, 5000, 15000, 30000, 60000];

type Envelope = AnyEnvelope;

export type LocalMessageHandler = (message: IMessage) => void;

type RelayAck = (response: unknown) => void;

type FlushResult = "sent" | "busy" | "failed" | "waiting";

class EnvelopeRejected extends Error {}

let socket: Socket | undefined;
let onLocalMessage: LocalMessageHandler = () => undefined;
const inFlight = new Set<string>();
const resolvedTickets = new Map<string, IPeerIdentity>();
const pendingStatuses = new Map<string, Set<string>>();
let statusTimer: ReturnType<typeof setTimeout> | undefined;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
let retryAttempt = 0;

async function request<E extends RequestEvent>(event: E, data: RequestPayload<E>): Promise<RequestResult<E>> {
  if (!socket?.connected) {
    throw new Error("Socket is not connected");
  }
  const response: unknown = await socket.timeout(REQUEST_TIMEOUT).emitWithAck(event, encodeRequest(event, data));
  if (isRequestError(response)) {
    throw new EnvelopeRejected(String(response._error));
  }
  return decodeResult(event, response);
}

async function requestBinary<E extends BinaryRequestEvent>(event: E, data: RequestPayload<E>) {
  const response: unknown = await request(event, data);
  if (response instanceof ArrayBuffer || ArrayBuffer.isView(response)) {
    return response;
  }
  throw new Error(`Unexpected response for ${event}`);
}

function findConversation(conversationId: string) {
  return store.getState().conversation.data.find((c) => c._id === conversationId);
}

function hasMessage(conversationId: string, id: string) {
  return Boolean(store.getState().message[conversationId]?.some((m) => m._id === id));
}

function createEnvelope<E extends Envelope>(kind: E["kind"], conversationId: string, payload: E["payload"], id = objectId()) {
  return { id, kind, conversationId, from: auth.user._id, createdAt: new Date().toISOString(), payload } as E;
}

export function startDelivery(client: Socket, handler: LocalMessageHandler) {
  socket = client;
  onLocalMessage = handler;
  client.on(EnvelopeEvent.RECEIVE, handleRelay);
  client.on("connect", () => void onConnect());
  if (client.connected) {
    void onConnect();
  }
  window.addEventListener("online", () => void flushOutbox());
  // Background Sync fired while the app is open: the service worker leaves the flush to us.
  navigator.serviceWorker?.addEventListener("message", (event: MessageEvent<{ type?: string }>) => {
    if (event.data?.type === FLUSH_OUTBOX) {
      void flushOutbox();
    }
  });
  startPeer(registerPeer, receiveFromPeer).catch((err) => console.warn("Unable to start peer", err));
  syncHistory().catch((err) => console.warn("Unable to sync message history", err));
}

async function onConnect() {
  wakePeer();
  registerPeer();
  try {
    await syncPending();
  } catch (err) {
    console.warn("Unable to sync pending envelopes", err);
  }
  await flushOutbox();
}

function registerPeer() {
  const peerId = getPeerId();
  if (peerId && socket?.connected) {
    request(PeerEvent.REGISTER, { peerId }).catch((err) => console.warn("Unable to register peer", err));
  }
}

function isMirrored(envelope: Envelope) {
  return envelope.kind === "message" && envelope.payload.type !== "message";
}

async function handleRelay(data: unknown, ack: RelayAck) {
  try {
    const envelope = decodeEnvelope(data);
    await receive(envelope);
    if (!isMirrored(envelope)) {
      setTransport(envelope.conversationId, "relay");
    }
    ack({ status: "ok" });
  } catch (err) {
    console.warn("Unable to receive envelope", err);
  }
}

export async function listPeers(conversationId: string) {
  return decodePeerList(await requestBinary(PeerEvent.LIST, { conversationId }));
}

function hasRecipientDevice({ devices }: IPeerList) {
  return devices.some(({ userId }) => userId !== auth.user._id);
}

async function syncPending() {
  for (;;) {
    const { envelopes, invalid } = decodeEnvelopeBatch(await requestBinary(EnvelopeEvent.SYNC, {}));
    if (!envelopes.length && !invalid.length) {
      return;
    }
    if (invalid.length) {
      console.warn("Dropping undecodable envelopes", invalid);
    }
    for (const envelope of envelopes) {
      try {
        await receive(envelope);
      } catch (err) {
        console.warn("Unable to receive envelope", err);
      }
    }
    await request(EnvelopeEvent.ACK, encodeEnvelopeAck([...envelopes.map((e) => e.id), ...invalid]));
  }
}

async function resolveTicket(ticket: string) {
  const cached = resolvedTickets.get(ticket);
  if (cached) {
    return cached;
  }
  const sender = await request(PeerEvent.RESOLVE, { ticket });
  if (sender) {
    if (resolvedTickets.size >= RESOLVED_TICKET_LIMIT) {
      resolvedTickets.clear();
    }
    resolvedTickets.set(ticket, sender);
  }
  return sender;
}

async function maxImageBytes() {
  return (await getClientConfig()).maxImageKb * 1024;
}

function isPeerMessage({ id, payload }: MessageEnvelope, media: Uint8Array | undefined, maxBytes: number) {
  if (payload?._id !== id) {
    return false;
  }
  if (payload.type === "image") {
    return Boolean(media && media.byteLength <= maxBytes && payload.mime?.startsWith("image/"));
  }
  return payload.type === "message";
}

async function receiveFromPeer(envelope: Envelope, ticket: string, media?: Uint8Array) {
  const owner = await resolveTicket(ticket);
  if (!owner) {
    return false;
  }
  const conversation = findConversation(envelope.conversationId);
  if (!conversation || conversation.isGroup) {
    return false;
  }
  if (owner.userId !== auth.user._id && conversation.user?._id !== owner.userId) {
    return false;
  }
  if (envelope.kind === "message" && !isPeerMessage(envelope, media, media ? await maxImageBytes() : 0)) {
    return false;
  }
  if (envelope.kind === "message" && envelope.payload.type === "image" && media) {
    await saveLocalMedia(envelope.conversationId, envelope.id, new Blob([media.slice()], { type: envelope.payload.mime }));
    envelope.payload = { ...envelope.payload, file: undefined, thumb: undefined };
  }
  await receive({ ...envelope, from: owner.userId });
  setTransport(envelope.conversationId, "p2p");
  return true;
}

async function receive(envelope: Envelope) {
  switch (envelope.kind) {
    case "message":
      return receiveMessage(envelope);
    case "status":
      return applyStatus(envelope.conversationId, envelope.payload.messages, envelope.payload.status, envelope.from);
    case "delete":
      return applyDelete(envelope.conversationId, envelope.payload.messages, envelope.from);
  }
}

function toIncomingMessage({ payload, from, conversationId }: MessageEnvelope): db.StoredMessage {
  const status = payload.status ?? MessageStatus.SENT;
  return {
    _id: payload._id,
    userId: from,
    conversationId,
    text: payload.text,
    type: payload.type,
    status: payload.type === "message" ? Math.max(status, MessageStatus.SENT) : status,
    createdAt: new Date(payload.createdAt),
    parent: payload.parent ? { _id: payload.parent._id, text: payload.parent.text } : undefined,
    file: payload.file ?? undefined,
    thumb: payload.thumb ?? undefined,
    mime: payload.mime ?? undefined,
    size: payload.size ?? undefined,
  };
}

async function receiveMessage(envelope: MessageEnvelope) {
  const incoming = toIncomingMessage(envelope);
  const existing = await db.getMessage(incoming._id);
  const stored = existing ? { ...existing, ...incoming, status: Math.max(existing.status, incoming.status) } : incoming;
  await db.putMessages([stored]);
  const message = db.fromStoredMessage(stored);
  if (existing || hasMessage(stored.conversationId, stored._id)) {
    store.dispatch(messageActions.update({ ...message, _id: stored._id }));
    return;
  }
  onLocalMessage(message);
}

async function applyStatus(conversationId: string, ids: string[], status: MessageStatus, from: string) {
  const changed = await db.updateMessages(ids, (m) =>
    m.conversationId === conversationId && m.userId !== from && m.type !== "call" && status > m.status
      ? { ...m, status }
      : undefined,
  );
  if (changed.length) {
    store.dispatch(messageActions.setStatus({ conversationId, ids: changed.map((m) => m._id), status }));
  }
  const conversation = findConversation(conversationId);
  if (from === auth.user._id && status >= MessageStatus.SEEN && conversation?.unreads.length) {
    const seen = new Set(ids);
    store.dispatch(
      conversationActions.update({ _id: conversationId, unreads: conversation.unreads.filter((id) => !seen.has(id)) }),
    );
  }
}

async function applyDelete(conversationId: string, ids: string[], from: string) {
  const deleted = await db.deleteMessages(ids, (m) => m.conversationId === conversationId && m.userId === from);
  if (deleted.length) {
    store.dispatch(messageActions.remove({ conversationId, messages: deleted.map((m) => m._id) }));
  }
  return deleted;
}

async function markSent(envelope: Envelope) {
  if (envelope.kind !== "message") {
    return;
  }
  const changed = await db.updateMessages([envelope.id], (m) =>
    m.status < MessageStatus.SENT ? { ...m, status: MessageStatus.SENT } : undefined,
  );
  if (changed.length) {
    store.dispatch(
      messageActions.update({ _id: envelope.id, conversationId: envelope.conversationId, status: MessageStatus.SENT }),
    );
  }
}

async function flush(entry: db.OutboxEntry): Promise<FlushResult> {
  if (inFlight.has(entry.id)) {
    return "busy";
  }
  inFlight.add(entry.id);
  const delivered = new Set(entry.delivered);
  try {
    const { conversationId } = entry.envelope;
    const targets = await listPeers(conversationId);
    if (!hasRecipientDevice(targets)) {
      scheduleRetry();
      return "waiting";
    }
    await Promise.all(
      targets.peers
        .filter((target) => !delivered.has(target.deviceId))
        .map(async (target) => {
          if (await sendToPeer(target, entry.envelope)) {
            delivered.add(target.deviceId);
          }
        }),
    );
    const relayed = targets.devices.some(({ deviceId }) => !delivered.has(deviceId));
    if (relayed) {
      const { stored } = await request(
        EnvelopeEvent.SEND,
        encodeEnvelopeSend({ envelope: entry.envelope, delivered: [...delivered] }),
      );
      setTransport(conversationId, stored ? "server" : "relay");
    } else if (delivered.size) {
      setTransport(conversationId, "p2p");
    }
    await db.deleteOutbox(entry.id);
    await markSent(entry.envelope);
    return "sent";
  } catch (err) {
    if (err instanceof EnvelopeRejected) {
      console.warn("Envelope rejected", err.message);
      await db.deleteOutbox(entry.id);
      return "sent";
    }
    await db.putOutbox({ ...entry, delivered: [...delivered] });
    scheduleRetry();
    // If the app is closed before a retry succeeds, the service worker relays it.
    requestOutboxSync(auth.user._id).catch(() => undefined);
    return "failed";
  } finally {
    inFlight.delete(entry.id);
  }
}

function scheduleRetry() {
  if (retryTimer || !socket?.connected) {
    return;
  }
  const delay = RETRY_DELAYS[Math.min(retryAttempt, RETRY_DELAYS.length - 1)];
  retryAttempt++;
  retryTimer = setTimeout(() => {
    retryTimer = undefined;
    void flushOutbox();
  }, delay);
}

async function flushOutbox() {
  let waiting = false;
  for (const entry of await db.getOutbox()) {
    const result = await flush(entry);
    if (result === "failed") {
      return;
    }
    waiting ||= result === "waiting";
  }
  if (!waiting) {
    retryAttempt = 0;
  }
}

async function deliver(envelope: Envelope) {
  const entry: db.OutboxEntry = { id: envelope.id, envelope, delivered: [] };
  await db.putOutbox(entry);
  return flush(entry);
}

function messageEnvelope(message: db.StoredMessage) {
  const payload: IEnvelopeMessage = { ...message, createdAt: message.createdAt.toISOString() };
  return createEnvelope<MessageEnvelope>("message", message.conversationId, payload, message._id);
}

export async function deliverMessage(message: db.StoredMessage) {
  await db.putMessages([message]);
  return deliver(messageEnvelope(message));
}

export async function deliverMediaToPeers(message: db.StoredMessage, blob: Blob) {
  const { conversationId } = message;
  if (!getPeerId() || blob.size > (await maxImageBytes())) {
    return false;
  }
  const targets = await listPeers(conversationId);
  const reachable = new Set(targets.peers.map((target) => target.deviceId));
  if (!hasRecipientDevice(targets) || !targets.devices.every(({ deviceId }) => reachable.has(deviceId))) {
    return false;
  }
  const envelope = messageEnvelope(message);
  const media = new Uint8Array(await blob.arrayBuffer());
  const results = await Promise.all(targets.peers.map((target) => sendToPeer(target, envelope, media)));
  const delivered = new Set(targets.peers.filter((_, i) => results[i]).map((target) => target.deviceId));
  if (!targets.devices.every(({ deviceId }) => delivered.has(deviceId))) {
    return false;
  }
  setTransport(conversationId, "p2p");
  return true;
}

export async function sendStatus(conversationId: string, ids: string[], status: MessageStatus) {
  if (!ids.length) {
    return;
  }
  await applyStatus(conversationId, ids, status, auth.user._id);
  const key = `${conversationId}:${status}`;
  const queued = pendingStatuses.get(key) ?? new Set<string>();
  ids.forEach((id) => queued.add(id));
  pendingStatuses.set(key, queued);
  clearTimeout(statusTimer);
  statusTimer = setTimeout(flushStatuses, STATUS_DEBOUNCE);
}

function flushStatuses() {
  for (const [key, ids] of pendingStatuses) {
    const [conversationId, status] = key.split(":");
    void deliver(createEnvelope<StatusEnvelope>("status", conversationId, { messages: [...ids], status: Number(status) }));
  }
  pendingStatuses.clear();
}

export async function removeLocalMessages(conversationId: string, ids: string[]) {
  const deleted = await applyDelete(conversationId, ids, auth.user._id);
  if (deleted.length) {
    void deliver(createEnvelope<DeleteEnvelope>("delete", conversationId, { messages: deleted.map((m) => m._id) }));
  }
  return deleted;
}
