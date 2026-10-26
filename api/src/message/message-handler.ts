import fs from "fs";
import { createLogger } from "../libs/logger";
import type { Context } from "../koa";
import sharp from "sharp";
import { paths } from "../config";
import { Conversation } from "../conversation/conversation-model";
import { Message, MessageStatus } from "./message-model";
import { io } from "../server";
import { type IMessageReadPayload, MessageEvent } from "@yacs/dto/events";
import type { File } from "@koa/multer";
import type { User } from "../user/user-model";
import { onUpdateOnlineStatus } from "../user/user-handler";
import { v1 as uuid } from "uuid";
import type { SocketContext } from "../libs/socket";
import { ResponseError } from "../error";
import type { IConversation } from "../conversation/conversation-schema";
import { getConversationDevices, mirrorMessage } from "../envelope/envelope-service";
import type { Types } from "mongoose";

interface NotificationMessage {
  id: string;
  text: string;
  conversationId: string | Types.ObjectId;
}

function toPlainObject(data: any) {
  return JSON.parse(JSON.stringify(data));
}

const logger = createLogger("message/controller");

async function saveMedia(file: File) {
  try {
    const ext = file.originalname.split(".").pop();
    const name = `${uuid()}.${ext}`;
    const type = file.mimetype.split("/").shift() as any;
    await fs.promises.writeFile(`${paths.media}/${name}`, new Uint8Array(file.buffer));
    await sharp(file.buffer).resize(250, 200).toFile(`${paths.media}/thumb/${name}`);
    return {
      type,
      file: `/media/${name}`,
      thumb: `/media/thumb/${name}`,
    };
  } catch (err) {
    logger.error("Error saving media file %o", err as Error);
    return {
      type: "",
      file: "",
      thumb: "",
    };
  }
}

export async function sendFile(ctx: Context) {
  const user = ctx.state.user;
  const conversation = await Conversation.findOne({
    usersId: ctx.state.user._id,
    _id: ctx.params.conversation,
  });
  if (!conversation) {
    ctx.throw(422, "Invalid conversation");
  }
  const file = ctx.request.file;
  if (!(await isValidImage(file?.buffer))) {
    ctx.throw(422, "Image file is not valid");
  }
  const media = await saveMedia(file);
  const message = await conversation.addMessage({
    userId: user._id,
    conversationId: conversation._id,
    text: "Photo",
    ...media,
    mime: file.mimetype,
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
  const conversation = await Conversation.findById(ctx.params.conversation);
  if (!conversation) {
    return ctx.throw(422, "Invalid conversation");
  }
  const messagesWithFile = Message.find({
    userId: currentUser._id,
    conversationId: conversation._id,
    _id: { $in: ctx.request.body },
    type: "image",
  });
  for await (const message of messagesWithFile) {
    try {
      await message.delete();
    } catch (err: any) {
      logger.error("Error deleting message %s", err.message);
    }
  }
  await Message.model.deleteMany({
    conversationId: conversation._id,
    userId: currentUser._id,
    _id: { $in: ctx.request.body },
  });
  const user = await conversation.getUser(ctx.state.user);
  if (user) {
    io.to(user.id).emit(MessageEvent.DELETE_ALL, {
      conversationId: conversation.id,
      messages: ctx.request.body,
    });
  }
  conversation.attributes.messages = await getLatestConversationMessage(conversation);
  await conversation.save();
  ctx.body = {
    status: "ok",
  };
}

async function getLatestConversationMessage(conversation: Conversation): Promise<IConversation["messages"]> {
  const messages = await conversation.getMessages(undefined, {}, 1);
  return messages.map((x) => ({ text: x.text, _id: x.attributes._id, createdAt: x.attributes.createdAt }));
}

async function isValidImage(file: Buffer) {
  if (!file) {
    return false;
  }
  try {
    const meta = await sharp(file).metadata();
    if (!meta.size) {
      return false;
    }
    if (meta.size > 1024 * 1024 * 1.5) {
      logger.warn("File size too large");
      return false;
    }
  } catch (err) {
    return false;
  }
  return true;
}

export async function update(ctx: Context) {
  const message = await Message.findById(ctx.params.message);
  if (!message) {
    ctx.throw(422);
  }
  const currentUser = ctx.state.user;
  const conversation = await message.getConversation();
  if (!conversation || !conversation.hasUser(currentUser)) {
    ctx.throw(422);
  }
  const user = conversation.getUserId(currentUser);
  if (!user) {
    return;
  }
  const updatedMessage = await message.update(ctx.request.body);
  if (updatedMessage) {
    io.to(String(user)).emit(MessageEvent.UPDATE, updatedMessage);
  }
  ctx.body = { status: "ok" };
}

export async function onMessage({ socket, user: currentUser, data: payload }: SocketContext<any>) {
  const conversation = await Conversation.findOne({
    _id: payload.conversationId || payload.conversation_id,
    usersId: currentUser._id,
  });
  if (!conversation) {
    throw new Error("Invalid conversation");
  }
  // if (!conversation.isGroup) {
  //     const recipient = await conversation.getUser(currentUser);
  //     if (recipient) {
  //         await currentUser.can.sendMessage(conversation, recipient);
  //     }
  // }
  const message = await conversation.addMessage({
    ...payload,
    userId: currentUser._id,
    status: MessageStatus.SENT,
  });
  await conversation.save();
  const messagePayload = message.toJSON() as any;
  if (conversation.attributes.isGroup) {
    messagePayload.user = { _id: currentUser.id, name: currentUser.name };
  }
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

export async function onDeleteMessage({ user, data: payload }: SocketContext<any>) {
  const message = await Message.findById(payload._id);
  const conversation = await Conversation.findOne({
    _id: message!.attributes.conversationId,
    usersId: user._id,
  });
  if (!conversation) {
    return;
  }
  await message!.delete();
  for await (const other of conversation.getUsers(user)) {
    other.emit(MessageEvent.DELETE_ALL, {
      messages: [payload._id],
      conversationId: conversation.id,
    });
  }
}

export async function onUpdateMessage({ device, data: payload, user }: SocketContext<any>) {
  const { _id, noPersist, ...data } = payload;
  const message = await Message.findById(_id);
  if (!message) {
    throw new ResponseError("Invalid message");
  }
  const updated = noPersist ? { _id, conversationId: message.attributes.conversationId, ...data } : await message.update(data);
  if (!updated) {
    return updated;
  }
  let userId = String(message.userId);
  if (userId === user.id) {
    const conversation = await message.getConversation();
    userId = String(conversation?.getUserId(user));
  }
  if (userId) {
    io.to(userId).emit(MessageEvent.UPDATE, updated);
  }
  if (!user.isOnline) {
    await user.online(device);
    onUpdateOnlineStatus(user, true, false);
  }
  return updated;
}

export async function onTyping({ user, data: payload }: SocketContext<any>) {
  const conversation = await Conversation.findById(payload.conversationId);
  if (!conversation) {
    return;
  }
  for (const userId of conversation.attributes.usersId) {
    const uId = String(userId);
    if (uId === user.id) {
      continue;
    }
    if (conversation.isGroup) {
      payload.typing = payload.typing ? user.name! : false;
    }
    io.to(uId).emit(MessageEvent.TYPING, payload);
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
