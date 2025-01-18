import Axios from "axios";
import { Messages } from "@yacs/dto/message";
import type { IMessage, MessageEventPayload } from "./message.interface";
import { dateToJson } from "src/helpers/date";
import { type IMessageReadPayload, MessageEvent } from "@yacs/dto/events";
import type { IUser } from "../user/types";
import * as messageAction from "./message.action";
import * as conversationAction from "../conversation/conversation.action";
import { type AppState, store, type Dispatch } from "../store";
import { MessageStatus, Types } from "./types";
import * as device from "./../device";
import { getSocket } from "../socket";
import { notificationBell } from "../notification/notification.service";
import * as notificationAction from "../notification/notification.action";
import * as notify from "src/helpers/notification";
import { type IConversation } from "../conversation/types";
import shortid from "shortid";
import _ from "lodash";

const { omit } = _;

import { Socket } from "socket.io-client";

export const fetchAll = async (conversation: string, query: any = {}): Promise<IMessage[]> => {
  dateToJson(query);
  const { data } = await Axios.get(`/api/conversations/${conversation}/messages`, {
    params: query,
    responseType: "arraybuffer",
  });
  try {
    const messages = Messages.decode(Buffer.from(data));
    if (!messages.data) {
      return [];
    }
    return messages.data.map((message) => ({
      ...message,
      user: message.user ? { ...message.user, lastSeen: new Date(message.user?.lastSeen) } : undefined,
      key: message._id,
      createdAt: new Date(message.createdAt),
    }));
  } catch (err) {
    return [];
  }
};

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
  store.dispatch(messageAction.add({ ...message, key: message._id! }));
  store.dispatch(conversationAction.updateAndSort({ _id: message.conversationId, messages: [message] }));
}

export async function onMessage(message: IMessage, user?: IUser) {
  const state = store.getState();
  const isRead = state.conversation.active === message.conversationId;
  store.dispatch(messageAction.add({ ...message, key: message._id! }));
  store.dispatch(conversationAction.updateAndSort({ _id: message.conversationId, typing: false, messages: [message] }, !isRead));
  if (user) {
    store.dispatch(conversationAction.update({ _id: message.conversationId, user }));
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
  store.dispatch(messageAction.update(message));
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
  store.dispatch(messageAction.add(payload));
  const message = await sendRequest(socket, payload);
  store.dispatch({
    type: Types.UPDATE_KEY,
    payload: { ...message, key, status: MessageStatus.SENT },
  });
  store.dispatch(conversationAction.updateAndSort({ _id: conversation._id, reply: undefined, messages: [message] }));
  return message;
}

export const onRemoveMessages = async (data: { conversationId: string; messages: string[] }) => {
  store.dispatch(messageAction.removeAll(data.conversationId, data.messages));
};

export const onMessageRead = (payload: IMessageReadPayload) => {
  for (const id of payload.messages) {
    store.dispatch(
      messageAction.update({
        conversationId: payload.conversation,
        _id: id,
        key: id,
        status: MessageStatus.SEEN,
      }),
    );
  }
};

export const fetchNextMessages = (conversation: IConversation) => async (dispatch: Dispatch, getState: () => AppState) => {
  const { message: allMessage } = getState();
  const messages = allMessage[conversation._id] ?? [];
  const message = messages[messages.length - 1];
  if (!message) {
    return [];
  }
  const data = await fetchAll(conversation._id, { before: message.createdAt });
  if (!data.length) {
    return;
  }
  dispatch({
    type: Types.PREPEND,
    conversationId: conversation._id,
    payload: data,
  });
  return data;
};
