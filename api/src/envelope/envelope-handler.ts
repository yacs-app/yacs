import type { Socket } from "socket.io";
import type { AnyEnvelope, IEnvelopeSendResult } from "@yacs/dto/envelope";
import type {
  IPeerIdentity,
  IPeerListPayload,
  IPeerRegisterPayload,
  IPeerResolvePayload,
  IPeerTarget,
  IPeerTransferPayload,
  IPeerTransferTicket,
  IPeerTransferVerifyPayload,
} from "@yacs/dto/peer";
import { isValidObjectId } from "mongoose";
import { Message } from "../message/message-model";
import { io } from "../server";
import type { SocketContext } from "../libs/socket";
import type { Context } from "../koa";
import { ResponseError } from "../error";
import { Conversation } from "../conversation/conversation-model";
import type { User } from "../user/user-model";
import { sendNotification } from "../message/message-handler";
import { signPeerTicket, verifyPeerTicket } from "../libs/jwt";
import { PendingEnvelope } from "./envelope-model";
import { deviceRoom, dispatchEnvelope, getConversationDevices } from "./envelope-service";
import { limits } from "@yacs/dto/limits";
import { OK } from "@yacs/dto/requests";
import { createLogger } from "../libs/logger";
import { toBytes } from "@yacs/dto/bytes";
import { decodeEnvelopeAck, decodeEnvelopeSend, encodeEnvelopeBatch } from "@yacs/dto/envelope";
import { encodePeerList } from "@yacs/dto/peer";

const SYNC_BATCH = 200;
const logger = createLogger("envelope/handler");

const peers = new Map<string, Socket>();
const transfers = new Map<string, string>();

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

function readSend(data: unknown) {
  const bytes = toBytes(data);
  if (bytes.byteLength > limits.envelopeBytes) {
    throw new ResponseError("Envelope is too large");
  }
  try {
    return decodeEnvelopeSend(bytes);
  } catch {
    throw new ResponseError("Invalid envelope");
  }
}

function validateEnvelope(envelope: AnyEnvelope) {
  if (!envelope.id || envelope.id.length > 64) {
    throw new ResponseError("Invalid envelope");
  }
  if (envelope.kind === "message" && (envelope.payload._id !== envelope.id || envelope.payload.type !== "message")) {
    throw new ResponseError("Invalid message");
  }
}

function deviceIdOf(socket: Socket) {
  return String(socket.data.device._id);
}

export function onSendEnvelope({ socket, user, data }: SocketContext<unknown>) {
  return relayEnvelope(user, deviceIdOf(socket), data);
}

/**
 * HTTP twin of EnvelopeEvent.SEND, for the service worker's Background Sync
 * (app/sw.ts), which can't use the socket. Body: protobuf EnvelopeSend.
 */
export async function sendEnvelope(ctx: Context) {
  const data = await readBody(ctx, limits.envelopeBytes);
  try {
    ctx.body = await relayEnvelope(ctx.state.user, String(ctx.state.device._id), data);
  } catch (err) {
    if (err instanceof ResponseError) {
      return ctx.throw(422, err.message);
    }
    throw err;
  }
}

async function readBody(ctx: Context, limit: number) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of ctx.req) {
    size += (chunk as Buffer).byteLength;
    if (size > limit) {
      return ctx.throw(413, "Envelope is too large");
    }
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks);
}

/** Validates an EnvelopeSend from `senderDeviceId` and relays it to the conversation's other devices. */
async function relayEnvelope(user: User, senderDeviceId: string, data: unknown) {
  const { envelope, delivered } = readSend(data);
  validateEnvelope(envelope);
  const conversation = await findDirectConversation(user, envelope.conversationId);
  const trusted: AnyEnvelope = {
    ...envelope,
    from: user.id,
    conversationId: conversation.id,
    createdAt: isNaN(Date.parse(envelope.createdAt)) ? new Date().toISOString() : envelope.createdAt,
  };
  if (trusted.kind === "message") {
    trusted.payload = { ...trusted.payload, userId: user.id, conversationId: conversation.id };
  }
  const skip = new Set([senderDeviceId, ...delivered]);
  const devices = await getConversationDevices(conversation);
  const queued = await dispatchEnvelope(
    trusted,
    devices.filter((device) => !skip.has(device.deviceId)).map((device) => device.deviceId),
  );
  if (trusted.kind === "message" && queued.length) {
    const message = trusted.payload;
    for await (const recipient of conversation.getUsers(user)) {
      sendNotification(user, recipient, { id: trusted.id, text: message.text, conversationId: conversation.id });
    }
  }
  const recipientDevices = new Set(devices.filter((device) => device.userId !== user.id).map((device) => device.deviceId));
  const result: IEnvelopeSendResult = { status: "ok", stored: queued.some((deviceId) => recipientDevices.has(deviceId)) };
  return result;
}

export async function onSyncEnvelopes({ socket }: SocketContext) {
  const deviceId = socket.data.device._id;
  const { data, invalid } = encodeEnvelopeBatch((await PendingEnvelope.takeForDevice(deviceId, SYNC_BATCH)) as AnyEnvelope[]);
  if (invalid.length) {
    logger.warn("Dropping %d undeliverable envelopes for device %s", invalid.length, String(deviceId));
    await PendingEnvelope.ack(deviceId, invalid);
  }
  return data;
}

export async function onAckEnvelopes({ socket, data }: SocketContext<unknown>) {
  const ids = decodeEnvelopeAck(data);
  if (ids.length) {
    await PendingEnvelope.ack(socket.data.device._id, ids);
  }
  return OK;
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
  return OK;
}

export function onPeerDisconnect({ socket }: SocketContext) {
  const peerId = socket.data.peerId;
  if (peerId && peers.get(peerId)?.id === socket.id) {
    peers.delete(peerId);
  }
  const deviceId = deviceIdOf(socket);
  if (io.sockets.adapter.rooms.has(deviceRoom(deviceId))) {
    return;
  }
  for (const [messageId, owner] of transfers) {
    if (owner === deviceId) {
      transfers.delete(messageId);
    }
  }
}

export async function onListPeers({ socket, user, data }: SocketContext<IPeerListPayload>) {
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
  return encodePeerList({ devices, peers: targets });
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

async function senderPeerId(messageId: string) {
  const deviceId = transfers.get(messageId);
  if (!deviceId) {
    return undefined;
  }
  for (const remote of await io.in(deviceRoom(deviceId)).fetchSockets()) {
    if (remote.data.peerId) {
      return String(remote.data.peerId);
    }
  }
  return undefined;
}

export async function onTransferTicket({
  socket,
  user,
  data,
}: SocketContext<IPeerTransferPayload>): Promise<IPeerTransferTicket> {
  const message = await findTransfer(user, data?.messageId);
  if (String(message.userId) === user.id) {
    throw new ResponseError("Invalid transfer");
  }
  return {
    ticket: signPeerTicket({ sub: user.id, dev: deviceIdOf(socket), to: transferTarget(message.id) }),
    peerId: await senderPeerId(message.id),
  };
}

export async function onOfferTransfer({ socket, user, data }: SocketContext<IPeerTransferPayload>) {
  const message = await findTransfer(user, data?.messageId);
  if (String(message.userId) !== user.id) {
    throw new ResponseError("Invalid transfer");
  }
  transfers.set(message.id, deviceIdOf(socket));
  return OK;
}

export function onWithdrawTransfer({ socket, data }: SocketContext<IPeerTransferPayload>) {
  const messageId = data?.messageId;
  if (typeof messageId === "string" && transfers.get(messageId) === deviceIdOf(socket)) {
    transfers.delete(messageId);
  }
  return OK;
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
