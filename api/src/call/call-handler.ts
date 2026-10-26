import { CallEvent } from "@yacs/dto/events";
import type { Context } from "../koa";
import type { SocketContext } from "../libs/socket";
import { io } from "../server";
import { Conversation } from "../conversation/conversation-model";
import { Message, MessageStatus } from "../message/message-model";
import { createLogger } from "../libs/logger";
import { mirrorMessage } from "../envelope/envelope-service";

const logger = createLogger("call/controller");

interface IAnswerPayload {
  messageId: string;
}

export async function onAnswerCall({ user: currentUser, data: payload }: SocketContext<IAnswerPayload>) {
  const message = await Message.findById(payload.messageId);
  if (!message) {
    logger.warn("Call answer attempted for non-existent message %s", payload.messageId);
    return;
  }
  await message.update({
    status: MessageStatus.ACCEPTED,
  });

  const conversation = await message.getConversation();
  if (!conversation || !conversation.hasUser(currentUser)) {
    logger.warn("Call answer attempted for invalid conversation by user %s", currentUser.id);
    return;
  }
  const userId = conversation.getUserId(currentUser);
  if (!userId) {
    return;
  }
  logger.info("Call answered by user %s for message %s", currentUser.id, payload.messageId);
  io.to(String(userId)).emit(CallEvent.ANSWER, { messageId: message.attributes.id, conversationId: conversation.id });
}

interface ICallDisconnectPayload {
  messageId: string;
  duration: number;
}

export async function onDisconnectCall({ user: currentUser, data: payload }: SocketContext<ICallDisconnectPayload>) {
  const message = await Message.findById(payload.messageId);
  if (!message) {
    logger.warn("Call disconnect attempted for non-existent message %s", payload.messageId);
    return;
  }
  await message.update({
    size: payload.duration,
  });
  const conversation = await message.getConversation();
  if (!conversation || !conversation.hasUser(currentUser)) {
    logger.warn("Call disconnect attempted for invalid conversation by user %s", currentUser.id);
    return;
  }
  const userId = conversation.getUserId(currentUser);
  if (!userId) {
    return;
  }
  logger.info("Call disconnected by user %s for message %s, duration: %d", currentUser.id, payload.messageId, payload.duration);
  io.to(String(userId)).emit(CallEvent.DISCONNECT, { messageId: message.attributes.id, conversationId: conversation.id });
}

export async function call(ctx: Context) {
  const currentUser = ctx.state.user;
  const conversation = await Conversation.findById(ctx.params.conversation);
  if (!conversation) {
    logger.warn("Call attempted for invalid conversation %s by user %s", ctx.params.conversation, currentUser.id);
    ctx.throw(422, "Invalid conversation");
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
  io.to(user.id).emit(CallEvent.MAKE, message);
  ctx.body = message;
}
