import axios from "axios";
import { authenticate } from "src/auth/auth-service";
import type { IConversation } from "src/conversation/types";
import { ConversationsSchema } from "@yacs/dto/proto/conversation";
import { request } from "src/helpers/request";
import { conversationSchemaToConversation } from "src/conversation/schema-converter";
import { readConversations, readSession, writeConversations, writeSession } from "./session-cache";

export interface ConversationQuery {
  after?: Date | string;
}

export async function fetchConversations(query: ConversationQuery = {}): Promise<IConversation[]> {
  const after = query.after instanceof Date ? query.after.toJSON() : query.after;
  const [conversations] = await request.get("/api/conversations", ConversationsSchema, {
    params: { after },
  });
  return conversations.data.map<IConversation>(conversationSchemaToConversation);
}

const cachedSession = readSession();
const cachedConversations = cachedSession && readConversations(cachedSession.user._id);

export const isStartedFromCache = Boolean(cachedSession && cachedConversations);

export const auth = (isStartedFromCache && cachedSession) || (await authenticate());

export const conversations = (isStartedFromCache && cachedConversations) || (await fetchConversations());

if (!isStartedFromCache) {
  writeSession(auth);
  writeConversations(auth.user._id, conversations);
}

export async function addConnection(id: string) {
  const { data } = await axios.post(`/api/connect/${id}`);
  return data;
}
