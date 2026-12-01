import { createHmac } from "crypto";
import type {
  ICallAnswerPayload,
  ICallAnswerResult,
  ICallDisconnectPayload,
  IIceServer,
  IIceServersResponse,
} from "@yacs/dto/call";
import { CallEvent } from "@yacs/dto/events";
import { turn } from "../config";
import type { Context } from "../koa";
import type { SocketContext } from "../libs/socket";
import { io } from "../server";
import { isValidObjectId } from "mongoose";
import type { User } from "../user/user-model";
import { acceptCall, endCall, hasRivalCall, isBusy, ring, RING_TIMEOUT } from "./call-service";
import { Conversation } from "../conversation/conversation-model";
import { Message, MessageStatus } from "../message/message-model";
import { createLogger } from "../libs/logger";
import { mirrorMessage } from "../envelope/envelope-service";
import { MessageSchema } from "@yacs/dto/proto/message";
import { respond } from "../libs/proto";
import { toMessageInit } from "../conversation/conversation-wire";

const logger = createLogger("call/controller");

const STUN_SERVERS = ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"];

export function iceServers(ctx: Context) {
  const servers: IIceServer[] = [{ urls: STUN_SERVERS }];
  if (turn.urls.length && turn.secret) {
    const username = `${Math.floor(Date.now() / 1000) + turn.ttl}:${ctx.state.user.id}`;
    const credential = createHmac("sha1", turn.secret).update(username).digest("base64");
    servers.push({ urls: turn.urls, username, credential });
  }
  const body: IIceServersResponse = { iceServers: servers };
  ctx.set("Cache-Control", "no-store");
  ctx.body = body;
}

async function findMemberCall(user: User, messageId: unknown) {
  if (typeof messageId !== "string" || !isValidObjectId(messageId)) {
    return null;
  }
  const message = await Message.findOne({ _id: messageId, type: "call" });
  const conversation = await message?.getConversation();
  if (!message || !conversation?.hasUser(user)) {
    logger.warn("Call action attempted for invalid call %s by user %s", messageId, user.id);
    return null;
  }
  return message;
}

export async function onAnswerCall({ socket, user, data }: SocketContext<ICallAnswerPayload>): Promise<ICallAnswerResult> {
  const message = await findMemberCall(user, data?.messageId);
  if (!message) {
    return { ok: false, error: "Call not found" };
  }
  const call = await acceptCall(message.id, user.id);
  if (!call) {
    return { ok: false, error: "This call is no longer available" };
  }
  logger.info("Call answered by user %s for message %s", user.id, message.id);
  const answered = { messageId: message.id, conversationId: String(call.conversationId) };
  io.to(String(call.userId)).emit(CallEvent.ANSWER, answered);
  socket.to(user.id).emit(CallEvent.ANSWER, answered);
  return { ok: true };
}

export async function onDisconnectCall({ user, data }: SocketContext<ICallDisconnectPayload>) {
  const message = await findMemberCall(user, data?.messageId);
  if (!message) {
    return;
  }
  const duration = typeof data.duration === "number" ? data.duration : undefined;
  logger.info("Call ended by user %s for message %s, duration: %s", user.id, message.id, duration);
  await endCall(message.id, user.id, duration);
}

export async function reject(ctx: Context) {
  const message = await findMemberCall(ctx.state.user, ctx.params.message);
  if (!message) {
    return ctx.throw(404, "Call not found");
  }
  await endCall(message.id, ctx.state.user.id);
  ctx.body = { status: "ok" };
}

export async function call(ctx: Context) {
  const currentUser = ctx.state.user;
  const peerId: unknown = ctx.request.body?.peerId;
  if (typeof peerId !== "string" || !peerId || peerId.length > 64) {
    return ctx.throw(422, "Invalid peer");
  }
  const conversation = await Conversation.findOne({ _id: ctx.params.conversation, usersId: currentUser._id });
  if (!conversation || conversation.isGroup) {
    logger.warn("Call attempted for invalid conversation %s by user %s", ctx.params.conversation, currentUser.id);
    return ctx.throw(422, "Invalid conversation");
  }
  const receiver = await conversation.getUser(currentUser);
  if (!receiver) {
    logger.warn("Call attempted but no receiver found for conversation %s", conversation.id);
    return ctx.throw(422, "Call not possible to receiver found");
  }
  if (await isBusy(currentUser.id)) {
    return ctx.throw(409, "You are already in a call");
  }
  const busy = await isBusy(receiver.id);
  const message = await Message.create({
    userId: currentUser._id,
    conversationId: conversation._id,
    type: "call",
    text: "Call",
    status: busy ? MessageStatus.MISSED : MessageStatus.SENT,
    call: busy ? undefined : { peerId, receiverId: receiver._id, ringUntil: new Date(Date.now() + RING_TIMEOUT) },
  });
  if (busy) {
    mirrorMessage(conversation, message.attributes);
    logger.info("Call from %s to busy user %s", currentUser.id, receiver.id);
    return ctx.throw(409, `${receiver.name} is on another call`);
  }
  if (await hasRivalCall(message.attributes, receiver._id)) {
    await endCall(message.id);
    return ctx.throw(409, `${receiver.name} is on another call`);
  }
  mirrorMessage(conversation, message.attributes, ctx.state.device.id);
  logger.info("Call initiated by user %s to user %s in conversation %s", currentUser.id, receiver.id, conversation.id);
  await ring(message.attributes, currentUser, receiver);
  respond(ctx, MessageSchema, toMessageInit(message));
}
