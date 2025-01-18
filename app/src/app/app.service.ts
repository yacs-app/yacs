import axios from "axios";
import { authenticate } from "src/auth/authentication";
import { subscribe } from "../service-worker-register";
import { dateToJson } from "src/helpers/date";
import { request } from "src/helpers/request";
import { Conversations } from "@yacs/dto/conversation";
import type { IConversation } from "src/conversation/types";
import { conversationSchemaToConversation } from "src/conversation/schema-converter";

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

export const auth = await authenticate();
export const notificationSetting = await subscribe(auth.device.notification).catch(() => undefined);
export const conversations = await fetchAll({});

export async function addConnection(id: string) {
  const { data } = await axios.post(`/api/connect/${id}`);
  return data;
}
