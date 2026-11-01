import type { Socket } from "socket.io";
import type {
  EnvelopeKind,
  IEnvelope,
  IEnvelopeAckPayload,
  IEnvelopeSendPayload,
  IEnvelopeSendResult,
  IPeerList,
  IPeerIdentity,
  IPeerListPayload,
  IPeerRegisterPayload,
  IPeerResolvePayload,
  IPeerTarget,
  IPeerTransferPayload,
  IPeerTransferTicket,
  IPeerTransferVerifyPayload,
} from "@yacs/dto/events";
import { isValidObjectId } from "mongoose";
import { Message } from "../message/message-model";
import { io } from "../server";
import type { SocketContext } from "../libs/socket";
import { ResponseError } from "../error";
import { Conversation } from "../conversation/conversation-model";
import type { User } from "../user/user-model";
import { sendNotification } from "../message/message-handler";
import { signPeerTicket, verifyPeerTicket } from "../libs/jwt";
import { PendingEnvelope } from "./envelope-model";
import { dispatchEnvelope, getConversationDevices } from "./envelope-service";
import { limits } from "@yacs/dto/limits";

const SYNC_BATCH = 200;
const ENVELOPE_KINDS = new Set<EnvelopeKind>(["message", "status", "delete"]);

interface EnvelopeMessagePayload {
  _id: string;
  text: string;
  type: string;
  userId?: string;
  conversationId?: string;
}

const peers = new Map<string, Socket>();

async function findDirectConversation(user: User, conversationId: unknown) {
  if (typeof conversationId !== "string") {
    throw new ResponseError("Invalid conversation");
  }
  const conversation = await Conversation.findOne({ _id: conversationId, usersId: user._id, isGroup: { $ne: true } });
  if (!conversation) {
    throw new ResponseError("Invalid conversation");
  }
  return conversation;
}

function validateEnvelope(envelope: IEnvelope) {
  if (!envelope || typeof envelope.id !== "string" || !envelope.id || envelope.id.length > 64) {
    throw new ResponseError("Invalid envelope");
  }
  if (!ENVELOPE_KINDS.has(envelope.kind) || typeof envelope.payload !== "object" || !envelope.payload) {
    throw new ResponseError("Invalid envelope");
  }
  if (JSON.stringify(envelope).length > limits.envelopeBytes) {
    throw new ResponseError("Envelope is too large");
  }
  if (envelope.kind === "message") {
    const message = envelope.payload as EnvelopeMessagePayload;
    if (message._id !== envelope.id || message.type !== "message" || typeof message.text !== "string") {
      throw new ResponseError("Invalid message");
    }
  }
}

function deviceIdOf(socket: Socket) {
  return String(socket.data.device._id);
}

export async function onSendEnvelope({ socket, user, data }: SocketContext<IEnvelopeSendPayload>) {
  const { envelope, delivered = [] } = data ?? {};
  validateEnvelope(envelope);
  const conversation = await findDirectConversation(user, envelope.conversationId);
  const trusted: IEnvelope = {
    ...envelope,
    from: user.id,
    conversationId: conversation.id,
    createdAt: isNaN(Date.parse(envelope.createdAt)) ? new Date().toISOString() : envelope.createdAt,
  };
  if (trusted.kind === "message") {
    trusted.payload = { ...(trusted.payload as EnvelopeMessagePayload), userId: user.id, conversationId: conversation.id };
  }
  const skip = new Set([deviceIdOf(socket), ...delivered]);
  const devices = await getConversationDevices(conversation);
  const queued = await dispatchEnvelope(
    trusted,
    devices.filter((device) => !skip.has(device.deviceId)).map((device) => device.deviceId),
  );
  if (trusted.kind === "message" && queued.length) {
    const message = trusted.payload as EnvelopeMessagePayload;
    for await (const recipient of conversation.getUsers(user)) {
      sendNotification(user, recipient, { id: trusted.id, text: message.text, conversationId: conversation.id });
    }
  }
  const recipientDevices = new Set(devices.filter((device) => device.userId !== user.id).map((device) => device.deviceId));
  const result: IEnvelopeSendResult = { status: "ok", stored: queued.some((deviceId) => recipientDevices.has(deviceId)) };
  return result;
}

export async function onSyncEnvelopes({ socket }: SocketContext) {
  return PendingEnvelope.takeForDevice(socket.data.device._id, SYNC_BATCH);
}

export async function onAckEnvelopes({ socket, data }: SocketContext<IEnvelopeAckPayload>) {
  const ids = Array.isArray(data?.ids) ? data.ids.filter((id) => typeof id === "string") : [];
  if (ids.length) {
    await PendingEnvelope.ack(socket.data.device._id, ids);
  }
  return { status: "ok" };
}

export function onRegisterPeer({ socket, data }: SocketContext<IPeerRegisterPayload>) {
  const peerId = data?.peerId;
  if (typeof peerId !== "string" || !peerId || peerId.length > 64) {
    throw new ResponseError("Invalid peer");
  }
  const owner = peers.get(peerId);
  if (owner && owner.id !== socket.id && owner.connected) {
    throw new ResponseError("Peer is already registered");
  }
  if (socket.data.peerId) {
    peers.delete(socket.data.peerId);
  }
  socket.data.peerId = peerId;
  peers.set(peerId, socket);
  return { status: "ok" };
}

export function onPeerDisconnect({ socket }: SocketContext) {
  const peerId = socket.data.peerId;
  if (peerId && peers.get(peerId)?.id === socket.id) {
    peers.delete(peerId);
  }
}

export async function onListPeers({ socket, user, data }: SocketContext<IPeerListPayload>): Promise<IPeerList> {
  const conversation = await findDirectConversation(user, data?.conversationId);
  const ownDevice = deviceIdOf(socket);
  const devices = (await getConversationDevices(conversation)).filter((device) => device.deviceId !== ownDevice);
  const targets: IPeerTarget[] = [];
  for (const userId of conversation.attributes.usersId) {
    for (const remote of await io.in(String(userId)).fetchSockets()) {
      if (remote.id === socket.id || !remote.data.peerId) {
        continue;
      }
      const peerId: string = remote.data.peerId;
      targets.push({
        userId: String(userId),
        deviceId: String(remote.data.device._id),
        peerId,
        ticket: signPeerTicket({ sub: user.id, dev: ownDevice, to: peerId }),
      });
    }
  }
  return { devices, peers: targets };
}

function transferTarget(messageId: string) {
  return `transfer:${messageId}`;
}

async function findTransfer(user: User, messageId: unknown) {
  if (typeof messageId !== "string" || !isValidObjectId(messageId)) {
    throw new ResponseError("Invalid transfer");
  }
  const message = await Message.findById(messageId);
  const conversation = message?.attributes.type === "file" ? await message.getConversation() : null;
  if (!message || !conversation?.hasUser(user)) {
    throw new ResponseError("Invalid transfer");
  }
  return message;
}

export async function onTransferTicket({ socket, user, data }: SocketContext<IPeerTransferPayload>): Promise<IPeerTransferTicket> {
  const message = await findTransfer(user, data?.messageId);
  if (String(message.userId) === user.id) {
    throw new ResponseError("Invalid transfer");
  }
  return { ticket: signPeerTicket({ sub: user.id, dev: deviceIdOf(socket), to: transferTarget(message.id) }) };
}

export async function onVerifyTransfer({ user, data }: SocketContext<IPeerTransferVerifyPayload>): Promise<IPeerIdentity | null> {
  const message = await findTransfer(user, data?.messageId);
  const ticket = typeof data.ticket === "string" ? verifyPeerTicket(data.ticket) : null;
  if (String(message.userId) !== user.id || !ticket || ticket.to !== transferTarget(message.id)) {
    return null;
  }
  return { userId: ticket.sub, deviceId: ticket.dev };
}

export async function onResolvePeer({ socket, user, data }: SocketContext<IPeerResolvePayload>): Promise<IPeerIdentity | null> {
  const ticket = typeof data?.ticket === "string" ? verifyPeerTicket(data.ticket) : null;
  if (!ticket || !socket.data.peerId || ticket.to !== socket.data.peerId) {
    return null;
  }
  if (ticket.sub !== user.id) {
    const shared = await Conversation.exists({ isGroup: { $ne: true }, usersId: { $all: [user._id, ticket.sub] } });
    if (!shared) {
      return null;
    }
  }
  return { userId: ticket.sub, deviceId: ticket.dev };
}
