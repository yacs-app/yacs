import Axios from "axios";
import { Conversation } from "@yacs/dto/conversation";
import { type IConversation } from "./types";
import { conversationSchemaToConversation } from "./schema-converter";
import { store } from "../store";
import type { IUser } from "../user/types";
import { request } from "src/helpers/request";
import { conversationActions } from "./redux/conversation-slice";
import { getSocket } from "src/socket";
import { MessageEvent } from "@yacs/dto/events";
import { fetchConversations } from "src/app/app.service";

export const fetchAll = fetchConversations;

export const typingTimeout = 5;

export async function acceptCode(code: string) {
  try {
    const { data } = await Axios.post<IConversation>("/api/conversations/accept", { code });
    return data;
  } catch (err: any) {
    throw new Error(err.response?.data ?? err.message);
  }
}

export const fetch = async (id: string) => {
  try {
    const [conversation] = await request.get<Conversation>(`/api/conversations/${id}`, Conversation);
    return conversationSchemaToConversation(conversation);
  } catch (err: any) {
    throw err.response ? new Error(bufferToString(err.response.data)) : err;
  }
};

function bufferToString(buff: ArrayBuffer) {
  const decoder = new TextDecoder();
  return decoder.decode(buff);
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
  } catch (err: any) {
    throw new Error(err.response?.data ?? err.message);
  }
}

export async function createConversation(props: Partial<IConversation>) {
  const { data } = await Axios.post<IConversation>("/api/conversations", props);
  return data;
}

const conversationTyping: Map<string, { timer?: any; status: boolean }> = new Map();
export const sendTyping = (conversationId: string, status: boolean) => {
  if (conversationTyping.has(conversationId)) {
    if (conversationTyping.get(conversationId)?.status === status) {
      return;
    }
  }
  getSocket().emit(MessageEvent.TYPING, { conversationId, typing: status });
  conversationTyping.set(conversationId, { status });
  clearTyping(conversationId);
};

const clearTyping = (id: string) => {
  if (conversationTyping.get(id)?.timer) {
    clearTimeout(conversationTyping.get(id)?.timer);
  }
  conversationTyping.get(id)!.timer = setTimeout(() => {
    conversationTyping.delete(id);
  }, typingTimeout * 1000);
};

export const removeConversation = async (conversation: IConversation) => {
  store.dispatch(conversationActions.remove(conversation));
  await Axios.delete(`/api/conversations/${conversation._id}`);
};
