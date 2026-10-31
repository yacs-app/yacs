import { createHmac } from "crypto";
import { CallEvent, type IIceServer, type IIceServersResponse } from "@yacs/dto/events";
import { turn } from "../config";
import type { Context } from "../koa";
import type { SocketContext } from "../libs/socket";
import { io } from "../server";
import { Conversation } from "../conversation/conversation-model";
import { Message, MessageStatus } from "../message/message-model";
import { createLogger } from "../libs/logger";
import { mirrorMessage } from "../envelope/envelope-service";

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

interface IAnswerPayload {
  messageId: string;
}

export async function onAnswerCall({ socket, user: currentUser, data: payload }: SocketContext<IAnswerPayload>) {
  const message = await Message.findById(payload.messageId);
  if (!message) {
    logger.warn("Call answer attempted for non-existent message %s", payload.messageId);
    return;
  }
  const conversation = await message.getConversation();
  if (!conversation || !conversation.hasUser(currentUser)) {
    logger.warn("Call answer attempted for invalid conversation by user %s", currentUser.id);
    return;
  }
  await message.update({
    status: MessageStatus.ACCEPTED,
  });
  const userId = conversation.getUserId(currentUser);
  if (!userId) {
    return;
  }
  logger.info("Call answered by user %s for message %s", currentUser.id, payload.messageId);
  const answered = { messageId: message.attributes.id, conversationId: conversation.id };
  io.to(String(userId)).emit(CallEvent.ANSWER, answered);
  socket.to(currentUser.id).emit(CallEvent.ANSWER, answered);
}

interface ICallDisconnectPayload {
  messageId: string;
  duration: number;
}

export async function onDisconnectCall({ socket, user: currentUser, data: payload }: SocketContext<ICallDisconnectPayload>) {
  const message = await Message.findById(payload.messageId);
  if (!message) {
    logger.warn("Call disconnect attempted for non-existent message %s", payload.messageId);
    return;
  }
  const conversation = await message.getConversation();
  if (!conversation || !conversation.hasUser(currentUser)) {
    logger.warn("Call disconnect attempted for invalid conversation by user %s", currentUser.id);
    return;
  }
  if (typeof payload.duration === "number" && payload.duration > (message.attributes.size ?? 0)) {
    await message.update({ size: Math.floor(payload.duration) });
  }
  const userId = conversation.getUserId(currentUser);
  if (!userId) {
    return;
  }
  logger.info("Call disconnected by user %s for message %s, duration: %d", currentUser.id, payload.messageId, payload.duration);
  const disconnected = { messageId: message.attributes.id, conversationId: conversation.id };
  io.to(String(userId)).emit(CallEvent.DISCONNECT, disconnected);
  socket.to(currentUser.id).emit(CallEvent.DISCONNECT, disconnected);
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
  const message = await Message.create({
    userId: currentUser._id,
    conversationId: conversation._id,
    type: "call",
    text: "Call",
    status: MessageStatus.SENT,
  });
  const user = await conversation.getUser(currentUser);
  if (!user) {
    logger.warn("Call attempted but no receiver found for conversation %s", conversation.id);
    ctx.throw(422, "Call not possible to receiver found");
  }
  logger.info("Call initiated by user %s to user %s in conversation %s", currentUser.id, user.id, conversation.id);
  mirrorMessage(conversation, message.attributes, ctx.state.device.id);
  io.to(user.id).emit(CallEvent.MAKE, { ...message.toJSON(), callerPeerId: peerId });
  ctx.body = message;
}
