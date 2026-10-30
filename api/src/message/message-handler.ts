import { isValidObjectId, Types } from "mongoose";
import { createLogger } from "../libs/logger";
import type { Context } from "../koa";
import { Conversation } from "../conversation/conversation-model";
import { Message, MessageStatus, type IMessage, type MessageChanges } from "./message-model";
import type { IMessageProps } from "./message-schema";
import { imageFormat, removeMedia, saveImage } from "../libs/media";
import { io } from "../server";
import { type IMessageReadPayload, MessageEvent } from "@yacs/dto/events";
import type { User } from "../user/user-model";
import { onUpdateOnlineStatus } from "../user/user-handler";
import type { SocketContext } from "../libs/socket";
import { ResponseError } from "../error";
import type { IConversation } from "../conversation/conversation-schema";
import { getConversationDevices, mirrorMessage } from "../envelope/envelope-service";
import { limits } from "@yacs/dto/limits";

const CLIENT_MESSAGE_TYPES = new Set(["message", "file"]);

interface NotificationMessage {
  id: string;
  text: string;
  conversationId: string | Types.ObjectId;
}

function toPlainObject(data: unknown): unknown {
  return JSON.parse(JSON.stringify(data));
}

const logger = createLogger("message/controller");

interface IncomingParent {
  _id?: unknown;
  text?: unknown;
}

interface IncomingMessage {
  _id: unknown;
  conversationId?: unknown;
  text?: unknown;
  type?: unknown;
  parent?: IncomingParent;
  mime?: unknown;
  size?: unknown;
}

interface MessageRef {
  _id?: unknown;
}

interface IncomingMessageUpdate extends MessageRef {
  status?: unknown;
  error?: unknown;
  label?: unknown;
  noPersist?: unknown;
}

interface TypingPayload {
  conversationId?: unknown;
  typing?: unknown;
}

type ClientMessageFields = Pick<IMessageProps, "text" | "type" | "parent" | "mime" | "size">;

function toObjectIds(value: unknown) {
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string" && isValidObjectId(id)) : [];
}

function toMessageFields(payload: IncomingMessage): ClientMessageFields {
  if (typeof payload.text !== "string" || !payload.text.trim()) {
    throw new ResponseError("Message text is required");
  }
  const type = typeof payload.type === "string" && CLIENT_MESSAGE_TYPES.has(payload.type) ? payload.type : "message";
  const parent = payload.parent;
  return {
    text: payload.text,
    type: type as ClientMessageFields["type"],
    parent:
      parent && typeof parent._id === "string" && isValidObjectId(parent._id) && typeof parent.text === "string"
        ? { _id: new Types.ObjectId(parent._id), text: parent.text.slice(0, limits.quoteLength) }
        : undefined,
    mime: typeof payload.mime === "string" ? payload.mime : undefined,
    size: typeof payload.size === "number" ? payload.size : undefined,
  };
}

interface NewMessageId {
  kind: "new";
  _id: Types.ObjectId;
}

interface ExistingMessage {
  kind: "existing";
  message: IMessage;
}

type MessageIdClaim = NewMessageId | ExistingMessage;

async function claimMessageId(id: unknown, user: User, conversationId: Types.ObjectId): Promise<MessageIdClaim | null> {
  if (typeof id !== "string" || !isValidObjectId(id)) {
    return null;
  }
  const existing = await Message.model.findById(id);
  if (!existing) {
    return { kind: "new", _id: new Types.ObjectId(id) };
  }
  const isRetry = String(existing.userId) === user.id && existing.conversationId.equals(conversationId);
  return isRetry ? { kind: "existing", message: existing } : null;
}

async function findMemberMessage(user: User, id: unknown) {
  if (typeof id !== "string" || !isValidObjectId(id)) {
    return null;
  }
  const message = await Message.findById(id);
  const conversation = message && (await message.getConversation());
  return message && conversation?.hasUser(user) ? { message, conversation } : null;
}

export async function sendFile(ctx: Context) {
  const user = ctx.state.user;
  const conversation = await Conversation.findOne({
    usersId: ctx.state.user._id,
    _id: ctx.params.conversation,
  });
  if (!conversation) {
    return ctx.throw(422, "Invalid conversation");
  }
  const claim = await claimMessageId(ctx.request.body?._id, user, conversation._id);
  if (!claim) {
    return ctx.throw(422, "Invalid message id");
  }
  if (claim.kind === "existing") {
    ctx.body = claim.message;
    return;
  }
  const buffer = ctx.request.file?.buffer;
  const format = await imageFormat(buffer);
  if (!buffer || !format) {
    return ctx.throw(422, "Image file is not valid");
  }
  const media = await saveImage(buffer, format, { width: 250, height: 200 });
  const message = await conversation.addMessage({
    _id: claim._id,
    userId: user._id,
    conversationId: conversation._id,
    text: "Photo",
    type: "image",
    ...media,
    status: MessageStatus.SENT,
  });
  const mirrored = mirrorMessage(conversation, message, ctx.state.device.id);
  for await (const recipient of conversation.getUsers(user)) {
    if (!mirrored) {
      io.to(recipient.id).emit(MessageEvent.CREATE, toPlainObject(message));
    }
    sendNotification(user, recipient, message);
  }
  ctx.body = message;
}

export async function markSynced(ctx: Context): Promise<void> {
  const conversation = await Conversation.findOne({
    usersId: ctx.state.user._id,
    _id: ctx.params.conversation,
  });
  if (!conversation || conversation.isGroup) {
    return ctx.throw(422, "Invalid conversation");
  }
  const updated = await Conversation.model.findOneAndUpdate(
    { _id: conversation._id },
    { $addToSet: { syncedDevices: ctx.state.device._id } },
    { new: true, projection: "syncedDevices" },
  );
  const synced = new Set((updated?.syncedDevices ?? []).map(String));
  const devices = await getConversationDevices(conversation);
  if (devices.every((device) => synced.has(device.deviceId))) {
    await Message.model.deleteMany({ conversationId: conversation._id, type: { $in: ["message", "info"] } });
    await conversation.attributes.updateOne({ $set: { messages: [] } });
  }
  ctx.body = { status: "ok" };
}

export async function removeMessages(ctx: Context): Promise<void> {
  const currentUser = ctx.state.user;
  const conversation = await Conversation.findOne({ _id: ctx.params.conversation, usersId: currentUser._id });
  if (!conversation) {
    return ctx.throw(422, "Invalid conversation");
  }
  const owned = await Message.model.find(
    { conversationId: conversation._id, userId: currentUser._id, _id: { $in: toObjectIds(ctx.request.body) } },
    "_id file thumb",
  );
  await removeMedia(...owned.flatMap((message) => [message.file, message.thumb]));
  await Message.model.deleteMany({ _id: { $in: owned.map((message) => message._id) } });
  const removed = { conversationId: conversation.id, messages: owned.map((message) => message.id) };
  for await (const user of conversation.getUsers(currentUser, {}, "_id")) {
    io.to(user.id).emit(MessageEvent.DELETE_ALL, removed);
  }
  conversation.attributes.messages = await getLatestConversationMessage(conversation);
  await conversation.save();
  ctx.body = { status: "ok", messages: removed.messages };
}

async function getLatestConversationMessage(conversation: Conversation): Promise<IConversation["messages"]> {
  const messages = await conversation.getMessages(undefined, {}, 1);
  return messages.map((x) => ({ text: x.text, _id: x.attributes._id, createdAt: x.attributes.createdAt }));
}

export async function update(ctx: Context) {
  const found = await findMemberMessage(ctx.state.user, ctx.params.message);
  if (!found) {
    return ctx.throw(422, "Invalid message");
  }
  const status: unknown = ctx.request.body?.status;
  const userId = found.conversation.getUserId(ctx.state.user);
  const updatedMessage = typeof status === "number" ? await found.message.update({ status }) : undefined;
  if (updatedMessage && userId) {
    io.to(String(userId)).emit(MessageEvent.UPDATE, updatedMessage);
  }
  ctx.body = { status: "ok" };
}

export async function onMessage({ socket, user: currentUser, data: payload }: SocketContext<IncomingMessage>) {
  const conversation =
    typeof payload?.conversationId === "string" && isValidObjectId(payload.conversationId)
      ? await Conversation.findOne({ _id: payload.conversationId, usersId: currentUser._id })
      : null;
  if (!conversation) {
    throw new Error("Invalid conversation");
  }
  const claim = await claimMessageId(payload._id, currentUser, conversation._id);
  if (!claim) {
    throw new ResponseError("Invalid message id");
  }
  if (claim.kind === "existing") {
    return { ...claim.message.toObject(), isAuthor: true };
  }
  const message = await conversation.addMessage({
    _id: claim._id,
    ...toMessageFields(payload),
    conversationId: conversation._id,
    userId: currentUser._id,
    status: MessageStatus.SENT,
  });
  await conversation.save();
  const messagePayload = conversation.attributes.isGroup
    ? { ...message.toJSON(), user: { _id: currentUser.id, name: currentUser.name } }
    : message.toJSON();
  const selfMessage = { ...message.toObject(), isAuthor: true };
  if (mirrorMessage(conversation, message, socket.data.device.id)) {
    for await (const user of conversation.getUsers(currentUser)) {
      sendNotification(currentUser, user, message);
    }
    return selfMessage;
  }
  socket.broadcast.to(currentUser.id).emit(MessageEvent.CREATE, selfMessage);
  for await (const user of conversation.getUsers(currentUser)) {
    io.to(user.id).emit(MessageEvent.CREATE, messagePayload);
    sendNotification(currentUser, user, message);
  }
  return selfMessage;
}

export function sendNotification(sender: User, user: User, message: NotificationMessage) {
  if (user.isConnected) {
    return;
  }
  if (!user.notification.setting.message) {
    return;
  }
  user.notification
    .send({
      title: `${sender.name}`,
      body: message.text,
      data: { uri: `/${message.conversationId}`, messageId: message.id },
    })
    .catch((err) => {
      logger.error("Push Notification error %o", err);
    });
  logger.info("Notification sent to %s", user?.name);
}

export async function onDeleteMessage({ user, data }: SocketContext<MessageRef>) {
  const found = await findMemberMessage(user, data?._id);
  if (!found || String(found.message.userId) !== user.id) {
    return;
  }
  await found.message.delete();
  for await (const other of found.conversation.getUsers(user)) {
    other.emit(MessageEvent.DELETE_ALL, {
      messages: [found.message.id],
      conversationId: found.conversation.id,
    });
  }
}

export async function onUpdateMessage({ device, data, user }: SocketContext<IncomingMessageUpdate>) {
  const found = await findMemberMessage(user, data?._id);
  if (!found) {
    throw new ResponseError("Invalid message");
  }
  const { message, conversation } = found;
  const changes: MessageChanges = {};
  if (typeof data.status === "number") {
    changes.status = data.status;
  }
  if (typeof data.error === "string") {
    changes.error = data.error;
  }
  const persisted = data.noPersist ? undefined : await message.update(changes);
  const label = typeof data.label === "string" ? { label: data.label } : undefined;
  const reference = { _id: message.attributes._id, conversationId: message.attributes.conversationId };
  if (!persisted && !label) {
    return reference;
  }
  const updated = { ...(persisted ?? reference), ...label };
  const recipient = String(message.userId) === user.id ? conversation.getUserId(user) : message.userId;
  if (recipient) {
    io.to(String(recipient)).emit(MessageEvent.UPDATE, updated);
  }
  if (!user.isOnline) {
    await user.online(device);
    onUpdateOnlineStatus(user, true, false);
  }
  return updated;
}

export async function onTyping({ user, data }: SocketContext<TypingPayload>) {
  const conversation =
    typeof data?.conversationId === "string" && isValidObjectId(data.conversationId)
      ? await Conversation.findOne({ _id: data.conversationId, usersId: user._id })
      : null;
  if (!conversation) {
    return;
  }
  const typing = Boolean(data.typing);
  const payload = { conversationId: conversation.id, typing: conversation.isGroup && typing ? user.name : typing };
  for (const userId of conversation.attributes.usersId) {
    if (String(userId) !== user.id) {
      io.to(String(userId)).emit(MessageEvent.TYPING, payload);
    }
  }
}

export async function onMessageRead({ data, user }: SocketContext<IMessageReadPayload>) {
  const conversation = await Conversation.findById(data.conversation);
  if (!conversation) {
    return;
  }
  if (!conversation.hasUser(user)) {
    return;
  }
  await Message.read(data);
  for await (const other of conversation.getUsers(user, {}, "_id")) {
    io.to(other.id).emit(MessageEvent.READ, data);
  }
}
