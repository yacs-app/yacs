import { MessageSchema, MessagesSchema } from "@yacs/dto/proto/message";
import { errorMessage, request } from "src/helpers/request";
import { messageSchemaToMessage } from "src/conversation/schema-converter";
import type { IMessage } from "./types";
import { MessageEvent } from "@yacs/dto/events";
import type { IMessageReadPayload } from "@yacs/dto/message";
import type { IUser } from "../user/types";
import { type AppState, store } from "../store";
import { MessageStatus } from "./types";
import * as device from "../device";
import { getSocket } from "../socket";
import { notificationBell } from "../notification/service";
import * as notificationAction from "../notification/action";
import * as notify from "src/helpers/notification";
import { type IConversation } from "../conversation/types";
import { omit } from "lodash-es";

import { Socket } from "socket.io-client";
import { messageActions } from "./redux/message-slice";
import { conversationActions } from "src/conversation/redux/conversation-slice";
import { Photo } from "src/helpers/photo";
import { auth } from "src/app/service";
import { objectId } from "@yacs/utils/mongodb";
import { toStoredMessage } from "src/db/message-db";
import { saveLocalMedia } from "src/db/media-store";
import { deliverMediaToPeers, deliverMessage, sendStatus } from "./delivery";
import { setTransport } from "./transport";
import { loadMessages } from "./history";
import { limits } from "@yacs/dto/limits";

interface MessageQuery {
  before?: Date | string;
  after?: Date | string;
}

function toQueryDate(value?: Date | string) {
  return value instanceof Date ? value.toJSON() : value;
}

export async function fetchAll(conversation: string, query: MessageQuery = {}): Promise<IMessage[]> {
  const params = { before: toQueryDate(query.before), after: toQueryDate(query.after) };
  const [messages] = await request.get(`/api/conversations/${conversation}/messages`, MessagesSchema, { params });
  return messages.data.map(messageSchemaToMessage);
}

export function sendRequest(socket: Socket, payload: IMessage) {
  return new Promise<IMessage>((resolve) => {
    socket.emit(MessageEvent.CREATE, omit(payload, "status", "createdAt", "isAuthor"), (data: IMessage) => {
      resolve(data);
    });
  });
}

export function updateRequest(socket: Socket, payload: Partial<IMessage>) {
  socket.emit(MessageEvent.UPDATE, payload);
}

export function update(message: Partial<IMessage>) {
  getSocket().emit(MessageEvent.UPDATE, message);
}

export function add(message: IMessage) {
  store.dispatch(messageActions.add(message));
}

function isDirect(conversationId: string) {
  const conversation = store.getState().conversation.data.find((c) => c._id === conversationId);
  return Boolean(conversation && !conversation.isGroup);
}

export function addOrUpdate(message: IMessage) {
  const exists = store.getState().message[message.conversationId]?.some((m) => m._id === message._id);
  if (exists) {
    store.dispatch(messageActions.update({ ...message, _id: message._id! }));
    return false;
  }
  store.dispatch(messageActions.add(message));
  return true;
}

export function onLocalMessage(message: IMessage) {
  const state = store.getState();
  const isRead = message.isAuthor || state.conversation.active === message.conversationId;
  if (!addOrUpdate({ ...message, isRead }) || message.isAuthor || message.type === "call") {
    return;
  }
  handleNotification(message, state);
}

function sendReceipt(message: IMessage, status: MessageStatus) {
  if (isDirect(message.conversationId)) {
    void sendStatus(message.conversationId, [message._id!], status);
    return;
  }
  update({ _id: message._id, status });
}

export async function onMessage(message: IMessage, user?: IUser) {
  // Only add messages from other users to prevent duplicates
  // Our own messages are already added optimistically in sendMessage
  if (message.isAuthor) {
    // This is our own message coming back from server - ignore it
    // The message was already added optimistically in sendMessage
    // and will be updated via the direct server response, not the broadcast
    return;
  }

  const state = store.getState();
  const isRead = state.conversation.active === message.conversationId;
  store.dispatch(messageActions.add({ ...message, isRead }));
  if (user) {
    store.dispatch(conversationActions.update({ _id: message.conversationId, user }));
  }
  handleNotification(message, state);
}

function handleNotification(message: IMessage, state: AppState) {
  const setting = state.auth.user?.notificationSetting;
  const isActive = state.conversation.active === message.conversationId;
  if (isActive && device.isVisible()) {
    sendReceipt(message, MessageStatus.SEEN);
    return;
  }
  notificationBell();
  sendReceipt(message, MessageStatus.DELIVERED);
  const conversation = state.conversation.data.find((c) => c._id === message.conversationId);
  const notifyPayload = notificationAction.add({
    ref: message.conversationId,
    title: conversation?.user?.name ?? "User",
    body: message.text,
    uri: `/${message.conversationId}`,
  });
  store.dispatch(notifyPayload);
  if (!device.isVisible() && setting?.accept && message.type === "info") {
    notify.send({
      title: conversation?.user?.name ?? "User",
      body: message.text,
      uri: `/${conversation?.user}`,
    });
    return;
  }
  if (!device.isVisible() && setting?.message) {
    notify.send({
      title: conversation?.user?.name ?? "User",
      body: message.text,
      uri: `/${message.conversationId}`,
    });
  }
}

export function onMessageUpdate(message: IMessage) {
  store.dispatch(messageActions.update(message));
}

export async function sendMessage(conversation: IConversation, data: AtLeast<IMessage, "text">) {
  if (conversation.reply) {
    store.dispatch(conversationActions.update({ _id: conversation._id, reply: undefined }));
  }
  if (conversation.isGroup || (data.type && data.type !== "message")) {
    return sendServerMessage(conversation, data);
  }
  const id = objectId();
  const message: IMessage = {
    _id: id,
    userId: auth.user._id,
    type: "message",
    isAuthor: true,
    conversationId: conversation._id,
    createdAt: new Date(),
    parent: conversation.reply,
    status: MessageStatus.SENDING,
    ...data,
  };
  store.dispatch(messageActions.add(message));
  deliverMessage(toStoredMessage(message, auth.user._id)).catch((err) => {
    console.warn("Unable to send message", err);
    store.dispatch(messageActions.update({ _id: id, conversationId: conversation._id, _error: "Unable to save message" }));
  });
  return message;
}

async function sendServerMessage(conversation: IConversation, data: AtLeast<IMessage, "text">) {
  const socket = getSocket();
  const payload: IMessage = {
    _id: objectId(),
    type: "message",
    isAuthor: true,
    conversationId: conversation._id,
    createdAt: new Date(),
    parent: conversation.reply,
    status: MessageStatus.SENDING,
    ...data,
  };
  store.dispatch(messageActions.add(payload));
  const message = await sendRequest(socket, payload);
  store.dispatch(messageActions.update({ ...message, _id: payload._id, status: MessageStatus.SENT }));
  return message;
}

interface RemovedMessages {
  conversationId: string;
  messages: string[];
}

export async function onRemoveMessages(data: RemovedMessages) {
  store.dispatch(messageActions.remove({ conversationId: data.conversationId, messages: data.messages }));
}

const IMAGE_QUALITY = 92;
const PASSTHROUGH_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

async function encodeImage(photo: Photo | null, file: File): Promise<Blob> {
  if (!photo) {
    return file;
  }
  const isSupported = PASSTHROUGH_TYPES.has(file.type);
  if (isSupported && Math.max(photo.width, photo.height) <= limits.imageDimension) {
    return file;
  }
  const type = isSupported ? file.type : "image/jpeg";
  return (await photo.compress(limits.imageDimension, type).blob(IMAGE_QUALITY)) ?? file;
}

async function sendImageToPeers(message: IMessage, blob: Blob) {
  try {
    return await deliverMediaToPeers(toStoredMessage({ ...message, status: MessageStatus.SENT }, auth.user._id), blob);
  } catch (err) {
    console.warn("Unable to send image to peers", err);
    return false;
  }
}

export async function sendImage(conversation: IConversation, file: File) {
  const photo = await Photo.createFromFile(file);
  const formData = new FormData();
  const blob = await encodeImage(photo, file);
  const _id = objectId();
  formData.append("_id", _id);
  formData.append("file", blob, photo?.name ?? file.name);
  await saveLocalMedia(conversation._id, _id, blob);
  const payload: IMessage = {
    _id,
    text: "Photo",
    type: "image",
    isAuthor: true,
    conversationId: conversation._id,
    createdAt: new Date(),
    parent: conversation.reply,
    status: MessageStatus.SENDING,
  };
  store.dispatch(messageActions.add(payload));
  if (conversation.reply) {
    store.dispatch(conversationActions.update({ _id: conversation._id, reply: undefined }));
  }
  if (!conversation.isGroup && (await sendImageToPeers({ ...payload, mime: blob.type, size: blob.size }, blob))) {
    const sent = { _id, conversationId: conversation._id, mime: blob.type, size: blob.size, status: MessageStatus.SENT };
    store.dispatch(messageActions.update(sent));
    return { ...payload, ...sent };
  }
  try {
    const [saved] = await request(MessageSchema, {
      url: `/api/conversations/${conversation._id}/send-file`,
      method: "POST",
      data: formData,
    });
    // Proto booleans always decode (isAuthor=false); keep the local author/user fields.
    const { isAuthor: _isAuthor, user: _user, ...message } = messageSchemaToMessage(saved);
    store.dispatch(messageActions.update({ ...message, _id }));
    if (!conversation.isGroup) {
      setTransport(conversation._id, "server");
    }
    return message;
  } catch (err) {
    store.dispatch(messageActions.update({ _id, conversationId: conversation._id, _error: errorMessage(err) }));
    return undefined;
  }
}

export function updateSeen(conversation: IConversation) {
  if (conversation.isGroup) {
    getSocket().emit(MessageEvent.READ, {
      conversation: conversation._id,
      messages: conversation.unreads,
    });
  } else {
    void sendStatus(conversation._id, conversation.unreads, MessageStatus.SEEN);
  }
  store.dispatch(conversationActions.update({ _id: conversation._id, unreads: [] }));
}

export function onMessageRead(payload: IMessageReadPayload) {
  store.dispatch(
    messageActions.setStatus({ conversationId: payload.conversation, ids: payload.messages, status: MessageStatus.SEEN }),
  );
}

export function fetchNextMessages(conversation: IConversation, messages: IMessage[]) {
  const message = messages[messages.length - 1];
  if (!message) {
    return [];
  }
  if (!conversation.isGroup) {
    return loadMessages(conversation, message.createdAt);
  }
  return fetchAll(conversation._id, { before: message.createdAt });
}
