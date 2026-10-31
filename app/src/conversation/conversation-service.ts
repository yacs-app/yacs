import Axios, { AxiosError } from "axios";
import { ConversationSchema } from "@yacs/dto/proto/conversation";
import { type IConversation } from "./types";
import { conversationSchemaToConversation } from "./schema-converter";
import { store } from "../store";
import type { IUser } from "../user/types";
import { errorMessage, request } from "src/helpers/request";
import { conversationActions } from "./redux/conversation-slice";
import { getSocket } from "src/socket";
import { MessageEvent } from "@yacs/dto/events";
import { fetchConversations } from "src/app/app.service";
import * as notify from "./../helpers/notification";
import { updateConversation } from "./refresh";
import { updateSeen } from "src/message/message-service";
import { loadMessages } from "src/message/message-history";
import { messageActions } from "src/message/redux/message-slice";
import { deleteConversation } from "src/db/message-db";
import { deleteConversationMedia } from "src/db/media-store";
import * as notificationAction from "../notification/notification.action";

export const fetchAll = fetchConversations;

export const typingTimeout = 5;

export async function acceptCode(code: string) {
  try {
    const { data } = await Axios.post<IConversation>("/api/conversations/accept", { code });
    return data;
  } catch (err) {
    throw new Error(errorMessage(err));
  }
}

async function showLocalMessages(conversation: IConversation) {
  const messages = await loadMessages(conversation);
  store.dispatch(messageActions.load({ conversationId: conversation._id, messages }));
}

export async function fetch(id: string) {
  const known = store.getState().conversation.data.find((c) => c._id === id);
  const local = known && !known.isGroup ? showLocalMessages(known) : undefined;
  try {
    const [data] = await request.get(`/api/conversations/${id}`, ConversationSchema);
    const conversation = conversationSchemaToConversation(data);
    if (!conversation.isGroup) {
      await (local ?? showLocalMessages(conversation));
    }
    return conversation;
  } catch (err) {
    await local;
    throw err instanceof AxiosError ? new Error(errorMessage(err)) : err;
  }
}

export function onUpdateUser(payload: Partial<IUser>) {
  store.dispatch(conversationActions.updateUser(payload));
}

export function onConversationUpdate(payload: Partial<IConversation>) {
  store.dispatch(conversationActions.update(payload));
}

export async function connect(id: string) {
  try {
    const { data } = await Axios.post<IConversation>(`/api/connect/${id}`);
    return data;
  } catch (err) {
    throw new Error(errorMessage(err));
  }
}

export async function createConversation(props: Partial<IConversation>) {
  const { data } = await Axios.post<IConversation>("/api/conversations", props);
  return data;
}

type Timeout = ReturnType<typeof setTimeout>;
interface ITyping {
  conversationId: string;
  typing: boolean | string;
}

const conversationTimers: Map<string, Timeout> = new Map();
interface TypingState {
  timer?: ReturnType<typeof setTimeout>;
  status: boolean;
}

const conversationTyping = new Map<string, TypingState>();

export function sendTyping(conversationId: string, status: boolean) {
  if (conversationTyping.has(conversationId)) {
    if (conversationTyping.get(conversationId)?.status === status) {
      return;
    }
  }
  getSocket().emit(MessageEvent.TYPING, { conversationId, typing: status });
  conversationTyping.set(conversationId, { status });
  clearTyping(conversationId);
}

function clearTyping(id: string) {
  if (conversationTyping.get(id)?.timer) {
    clearTimeout(conversationTyping.get(id)?.timer);
  }
  conversationTyping.get(id)!.timer = setTimeout(() => {
    conversationTyping.delete(id);
  }, typingTimeout * 1000);
}

export function onTyping(payload: ITyping) {
  store.dispatch(
    conversationActions.update({
      _id: payload.conversationId,
      typing: payload.typing === true ? "typing" : payload.typing ? `${payload.typing} is typing` : false,
    }),
  );
  if (payload.typing) {
    if (conversationTimers.has(payload.conversationId)) {
      clearTimeout(conversationTimers.get(payload.conversationId)!);
    }
    conversationTimers.set(
      payload.conversationId,
      setTimeout(() => {
        store.dispatch(
          conversationActions.update({
            _id: payload.conversationId,
            typing: false,
          }),
        );
      }, typingTimeout * 1000),
    );
  }
}

export async function removeConversation(conversation: IConversation) {
  store.dispatch(conversationActions.remove(conversation));
  await Axios.delete(`/api/conversations/${conversation._id}`);
  await Promise.all([deleteConversation(conversation._id), deleteConversationMedia(conversation._id)]);
}

export function onNewConversation(payload: IConversation) {
  store.dispatch(conversationActions.add(payload));
  notify.send({
    title: payload.user?.name ?? "User",
    body: "New conversation",
    uri: `/${payload._id}`,
  });
}

export function onRemoveConversation(payload: Pick<IConversation, "_id">) {
  store.dispatch(conversationActions.remove(payload));
  Promise.all([deleteConversation(payload._id), deleteConversationMedia(payload._id)]).catch((err) =>
    console.warn("Unable to delete local messages", err),
  );
}

export function onReconnect() {
  updateConversation();
}

export function onWakeUp() {
  const state = store.getState();
  if (!state.conversation?.active) {
    return;
  }
  const conversation = state.conversation.data.find((a) => a._id === state.conversation.active);
  if (!conversation) {
    return;
  }
  store.dispatch(notificationAction.clearByRef(conversation._id));
  updateSeen(conversation);
}
