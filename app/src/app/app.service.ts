import axios from "axios";
import { authenticate } from "src/auth/authentication";
import { subscribe } from "../service-worker-register";
import { dateToJson } from "src/helpers/date";
import type { IConversation } from "src/conversation/types";
import { Conversations } from "@yacs/dto/conversation";
import { request } from "src/helpers/request";
import { conversationSchemaToConversation } from "src/conversation/schema-converter";

export const fetchConversations = async (query: any = {}): Promise<IConversation[]> => {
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

const notificationSetting = await subscribe(auth.device.notification).catch(() => undefined);
if (notificationSetting) {
  auth.user.notificationSetting = notificationSetting;
}

export const conversations = await fetchConversations({});

export async function addConnection(id: string) {
  const { data } = await axios.post(`/api/connect/${id}`);
  return data;
}
