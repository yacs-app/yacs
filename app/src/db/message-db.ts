import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { omit } from "lodash-es";
import type { IEnvelope } from "@yacs/dto/events";
import { auth } from "src/app/app.service";
import { type IMessage, MessageStatus } from "src/message/message-types";

const PAGE_SIZE = 20;
const MAX_DATE = new Date(8.64e15);
const TRANSIENT_FIELDS = [
  "key",
  "isAuthor",
  "sender",
  "receiver",
  "progress",
  "transferrate",
  "label",
  "_error",
  "isRead",
  "user",
  "file",
] as const;

export interface StoredMessage extends Omit<IMessage, (typeof TRANSIENT_FIELDS)[number]> {
  _id: string;
  userId: string;
  file?: string;
}

export interface OutboxEntry {
  id: string;
  envelope: IEnvelope;
  delivered: string[];
}

interface SyncedConversation {
  conversationId: string;
}

interface MessageIndexes {
  [name: string]: IDBValidKey;
  byConversation: [string, Date];
  byStatus: [string, number];
}

interface MessageStore {
  key: string;
  value: StoredMessage;
  indexes: MessageIndexes;
}

interface OutboxStore {
  key: string;
  value: OutboxEntry;
}

interface SyncedStore {
  key: string;
  value: SyncedConversation;
}

interface MessageDB extends DBSchema {
  messages: MessageStore;
  outbox: OutboxStore;
  synced: SyncedStore;
}

type MessageUpdater = (message: StoredMessage) => StoredMessage | undefined;
type MessagePredicate = (message: StoredMessage) => boolean;

let database: Promise<IDBPDatabase<MessageDB>> | undefined;

function getDB() {
  database ??= openDB<MessageDB>(`yacs-messages-${auth.user._id}`, 1, {
    upgrade(db) {
      const messages = db.createObjectStore("messages", { keyPath: "_id" });
      messages.createIndex("byConversation", ["conversationId", "createdAt"]);
      messages.createIndex("byStatus", ["conversationId", "status"]);
      db.createObjectStore("outbox", { keyPath: "id" });
      db.createObjectStore("synced", { keyPath: "conversationId" });
    },
  }).catch((err) => {
    database = undefined;
    throw err;
  });
  return database;
}

export function toStoredMessage(message: IMessage, userId: string): StoredMessage {
  return {
    ...omit(message, TRANSIENT_FIELDS),
    _id: message._id!,
    userId,
    createdAt: new Date(message.createdAt),
    file: typeof message.file === "string" ? message.file : undefined,
  };
}

export function fromStoredMessage(message: StoredMessage): IMessage {
  return { ...message, key: message._id, isAuthor: message.userId === auth.user._id };
}

export async function getMessage(id: string) {
  return (await getDB()).get("messages", id);
}

export async function getMessages(conversationId: string, before?: Date, limit = PAGE_SIZE) {
  const db = await getDB();
  const range = IDBKeyRange.bound([conversationId, new Date(0)], [conversationId, before ?? MAX_DATE], false, Boolean(before));
  const messages: StoredMessage[] = [];
  let cursor = await db.transaction("messages").store.index("byConversation").openCursor(range, "prev");
  while (cursor && messages.length < limit) {
    messages.push(cursor.value);
    cursor = await cursor.continue();
  }
  return messages;
}

export async function getUnreadIds(conversationId: string) {
  const db = await getDB();
  const range = IDBKeyRange.bound([conversationId, MessageStatus.SENDING], [conversationId, MessageStatus.SEEN], false, true);
  const messages = await db.getAllFromIndex("messages", "byStatus", range);
  return messages.filter((m) => m.userId !== auth.user._id && m.type !== "info").map((m) => m._id);
}

export async function putMessages(messages: StoredMessage[]) {
  const tx = (await getDB()).transaction("messages", "readwrite");
  await Promise.all([...messages.map((message) => tx.store.put(message)), tx.done]);
}

export async function insertMissingMessages(messages: StoredMessage[]) {
  const tx = (await getDB()).transaction("messages", "readwrite");
  for (const message of messages) {
    if (!(await tx.store.getKey(message._id))) {
      await tx.store.put(message);
    }
  }
  await tx.done;
}

export async function updateMessages(ids: string[], update: MessageUpdater) {
  const tx = (await getDB()).transaction("messages", "readwrite");
  const changed: StoredMessage[] = [];
  for (const id of ids) {
    const message = await tx.store.get(id);
    const next = message && update(message);
    if (next) {
      await tx.store.put(next);
      changed.push(next);
    }
  }
  await tx.done;
  return changed;
}

export async function deleteMessages(ids: string[], predicate: MessagePredicate = () => true) {
  const tx = (await getDB()).transaction("messages", "readwrite");
  const deleted: StoredMessage[] = [];
  for (const id of ids) {
    const message = await tx.store.get(id);
    if (message && predicate(message)) {
      await tx.store.delete(id);
      deleted.push(message);
    }
  }
  await tx.done;
  return deleted;
}

export async function deleteConversation(conversationId: string) {
  const tx = (await getDB()).transaction(["messages", "synced"], "readwrite");
  const range = IDBKeyRange.bound([conversationId, new Date(0)], [conversationId, MAX_DATE]);
  let cursor = await tx.objectStore("messages").index("byConversation").openCursor(range);
  while (cursor) {
    await cursor.delete();
    cursor = await cursor.continue();
  }
  await tx.objectStore("synced").delete(conversationId);
  await tx.done;
}

export async function putOutbox(entry: OutboxEntry) {
  await (await getDB()).put("outbox", entry);
}

export async function getOutbox() {
  return (await getDB()).getAll("outbox");
}

export async function deleteOutbox(id: string) {
  await (await getDB()).delete("outbox", id);
}

export async function isSynced(conversationId: string) {
  return Boolean(await (await getDB()).getKey("synced", conversationId));
}

export async function markSynced(conversationId: string) {
  await (await getDB()).put("synced", { conversationId });
}
