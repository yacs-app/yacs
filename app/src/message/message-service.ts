import Axios from "axios";
import { Messages } from "@yacs/dto/message";
import type { IMessage, MessageEventPayload } from "./message-types";
import { dateToJson } from "src/helpers/date";
import { type IMessageReadPayload, MessageEvent } from "@yacs/dto/events";
import type { IUser } from "../user/types";
import { type AppState, store } from "../store";
import { MessageStatus } from "./message-types";
import * as device from "../device";
import { getSocket } from "../socket";
import { notificationBell } from "../notification/notification.service";
import * as notificationAction from "../notification/notification.action";
import * as notify from "src/helpers/notification";
import { type IConversation } from "../conversation/types";
import shortid from "shortid";
import { omit } from "lodash-es";

import { Socket } from "socket.io-client";
import { messageActions } from "./redux/message-slice";
import { conversationActions } from "src/conversation/redux/conversation-slice";
import Photo from "src/helpers/photo";
import axios from "axios";

export async function fetchAll(conversation: string, query: any = {}): Promise<IMessage[]> {
  dateToJson(query);
  const { data } = await Axios.get(`/api/conversations/${conversation}/messages`, {
    params: query,
    responseType: "arraybuffer",
  });
  try {
    const messages = Messages.decode(new Uint8Array(data));
    if (!messages.data) {
      return [];
    }
    return messages.data.map((message) => ({
      ...message,
      isAuthor: message.isAuthor!,
      type: message.type!,
      user: message.user ? { ...message.user, lastSeen: new Date(message.user?.lastSeen) } : undefined,
      key: message._id,
      createdAt: new Date(message.createdAt),
    }));
  } catch (_err) {
    return [];
  }
}

export function sendRequest(socket: Socket, payload: IMessage) {
  return new Promise<IMessage>((resolve) => {
    socket.emit(MessageEvent.CREATE, omit(payload, "key", "status", "createdAt", "isAuthor"), (data: MessageEventPayload) => {
      resolve({ ...data, key: payload.key });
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
  store.dispatch(messageActions.add({ ...message, key: message._id! }));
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
  store.dispatch(messageActions.add({ ...message, key: message._id!, isRead }));
  if (user) {
    store.dispatch(conversationActions.update({ _id: message.conversationId, user }));
  }
  handleNotification(message, state);
}

function handleNotification(message: IMessage, state: AppState) {
  const socket = getSocket();
  const setting = state.auth.user?.notificationSetting;
  const isActive = state.conversation.active === message.conversationId;
  if (isActive && device.isVisible()) {
    update({ _id: message._id, status: MessageStatus.SEEN });
    return;
  }
  notificationBell();
  socket.emit(MessageEvent.UPDATE, { _id: message._id, status: MessageStatus.DELIVERED });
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
  const socket = getSocket();
  const key = shortid();
  const payload: IMessage = {
    key,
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
  store.dispatch(messageActions.updateByKey({ ...message, key, status: MessageStatus.SENT }));
  return message;
}

interface RemovedMessages {
  conversationId: string;
  messages: string[];
}

export async function onRemoveMessages(data: RemovedMessages) {
  store.dispatch(messageActions.remove({ conversationId: data.conversationId, messages: new Set(data.messages) }));
}

export async function sendImage(conversation: IConversation, file: File) {
  const photo = await Photo.createFromFile(file);
  const formData = new FormData();
  const blob = (await photo?.compress(1024).blob(80))!;
  formData.append("file", blob, photo?.name);
  const key = new Date().getTime().toString();
  const payload: IMessage = {
    key,
    text: photo!.name!,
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
  try {
    const { data: message } = await axios.post(`/api/conversations/${conversation._id}/send-file`, formData);
    store.dispatch(messageActions.updateByKey({ ...message, key }));
    return message;
  } catch (err: any) {
    store.dispatch(
      messageActions.updateByKey({ key, conversationId: conversation._id, _error: err.response?.data ?? err.message }),
    );
  }
}

export function updateSeen(conversation: IConversation) {
  const socket = getSocket();
  socket.emit(MessageEvent.READ, {
    conversation: conversation._id,
    messages: conversation.unreads,
  });
  store.dispatch(conversationActions.update({ _id: conversation._id, unreads: [] }));
}

export function onMessageRead(payload: IMessageReadPayload) {
  for (const id of payload.messages) {
    store.dispatch(
      messageActions.update({
        conversationId: payload.conversation,
        _id: id,
        status: MessageStatus.SEEN,
      }),
    );
  }
}

export function fetchNextMessages(conversation: IConversation, messages: IMessage[]) {
  const message = messages[messages.length - 1];
  if (!message) {
    return [];
  }
  return fetchAll(conversation._id, { before: message.createdAt });
}
