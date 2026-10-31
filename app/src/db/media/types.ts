import type { DBSchema } from "idb";

export interface MediaRecord {
  key: string;
  conversationId: string;
  blob: Blob;
  createdAt: number;
}

interface MediaIndexes {
  [name: string]: IDBValidKey;
  byConversation: string;
}

interface MediaObjectStore {
  key: string;
  value: MediaRecord;
  indexes: MediaIndexes;
}

export interface MediaDB extends DBSchema {
  media: MediaObjectStore;
}
