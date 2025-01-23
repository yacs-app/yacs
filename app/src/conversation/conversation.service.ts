import Axios from "axios";
import { Conversation, Conversations } from "@yacs/dto/conversation";
import { type IConversation, Types, type IUpdateUser } from "./types";
import { dateToJson } from "../helpers/date";
import { conversationSchemaToConversation } from "./schema-converter";
import { store } from "../store";
import type { IUser } from "../user/types";
import { request } from "src/helpers/request";

export async function acceptCode(code: string) {
  try {
    const { data } = await Axios.post<IConversation>("/api/conversations/accept", { code });
    return data;
  } catch (err: any) {
    throw new Error(err.response?.data ?? err.message);
  }
}

export const fetchAll = async (query: any = {}): Promise<IConversation[]> => {
  dateToJson(query);
  const [conversations] = await request.get<Conversations>("/api/conversations", Conversations, {
    params: query,
  });
  if (!conversations.data) {
    return [];
  }
  return conversations.data.map<IConversation>(conversationSchemaToConversation);
};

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

export const updateUser = (payload: any): IUpdateUser => ({ type: Types.UPDATE_USER, payload });

export function onUpdateUser(payload: Partial<IUser>) {
  store.dispatch(updateUser(payload) as any);
}

export function onConversationUpdate(payload: Partial<IConversation>) {
  store.dispatch({
    type: Types.UPDATE,
    payload,
  });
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
