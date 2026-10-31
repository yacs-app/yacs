import type { IConversation } from "src/conversation/types";
import type { IAuthResponse } from "src/auth/auth-service";

const SESSION_KEY = "yacs:session";
const CONVERSATIONS_KEY = "yacs:conversations";
const DATE_KEYS = new Set(["createdAt", "updatedAt", "lastSeen"]);

function reviveDates(key: string, value: unknown) {
  return DATE_KEYS.has(key) && typeof value === "string" ? new Date(value) : value;
}

function read<T>(key: string): T | undefined {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw, reviveDates) as T) : undefined;
  } catch {
    return undefined;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    localStorage.removeItem(key);
  }
}

function conversationsKey(userId: string) {
  return `${CONVERSATIONS_KEY}:${userId}`;
}

export function readSession() {
  return read<IAuthResponse>(SESSION_KEY);
}

export function writeSession(session: IAuthResponse) {
  write(SESSION_KEY, session);
}

export function readConversations(userId: string) {
  return read<IConversation[]>(conversationsKey(userId));
}

export function writeConversations(userId: string, conversations: IConversation[]) {
  write(
    conversationsKey(userId),
    conversations.map((conversation): IConversation => ({
      ...conversation,
      messages: conversation.messages.slice(0, 1),
      typing: false,
      isFetched: false,
      isFetching: false,
      reply: undefined,
    })),
  );
}

export function clearSessionCache() {
  const session = readSession();
  localStorage.removeItem(SESSION_KEY);
  if (session) {
    localStorage.removeItem(conversationsKey(session.user._id));
  }
}
