import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { auth } from "src/app/app.service";

const CACHE_PREFIX = "/__local-media/";
const CONVERSATION_HEADER = "x-conversation-id";

interface MediaRecord {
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

interface MediaDB extends DBSchema {
  media: MediaObjectStore;
}

function storeName() {
  return `yacs-media-${auth.user._id}`;
}

abstract class MediaBackend {
  abstract get(key: string): Promise<Blob | undefined>;
  abstract put(record: MediaRecord): Promise<void>;
  abstract delete(keys: string[]): Promise<void>;
  abstract deleteConversation(conversationId: string): Promise<void>;
}

class IndexedDbMediaBackend extends MediaBackend {
  private constructor(private readonly db: IDBPDatabase<MediaDB>) {
    super();
  }

  static async open() {
    const db = await openDB<MediaDB>(storeName(), 1, {
      upgrade(database) {
        database.createObjectStore("media", { keyPath: "key" }).createIndex("byConversation", "conversationId");
      },
    });
    return new IndexedDbMediaBackend(db);
  }

  async get(key: string) {
    return (await this.db.get("media", key))?.blob;
  }

  async put(record: MediaRecord) {
    await this.db.put("media", record);
  }

  async delete(keys: string[]) {
    const tx = this.db.transaction("media", "readwrite");
    await Promise.all([...keys.map((key) => tx.store.delete(key)), tx.done]);
  }

  async deleteConversation(conversationId: string) {
    const tx = this.db.transaction("media", "readwrite");
    let cursor = await tx.store.index("byConversation").openCursor(conversationId);
    while (cursor) {
      await cursor.delete();
      cursor = await cursor.continue();
    }
    await tx.done;
  }
}

class CacheMediaBackend extends MediaBackend {
  private constructor(private readonly cache: Cache) {
    super();
  }

  static async open() {
    if (!("caches" in window)) {
      throw new Error("Cache Storage is not available");
    }
    return new CacheMediaBackend(await caches.open(storeName()));
  }

  private url(key: string) {
    return `${CACHE_PREFIX}${encodeURIComponent(key)}`;
  }

  async get(key: string) {
    return (await this.cache.match(this.url(key)))?.blob();
  }

  async put({ key, conversationId, blob }: MediaRecord) {
    await this.cache.put(this.url(key), new Response(blob, { headers: { [CONVERSATION_HEADER]: conversationId } }));
  }

  async delete(keys: string[]) {
    await Promise.all(keys.map((key) => this.cache.delete(this.url(key))));
  }

  async deleteConversation(conversationId: string) {
    for (const request of await this.cache.keys()) {
      const response = await this.cache.match(request);
      if (response?.headers.get(CONVERSATION_HEADER) === conversationId) {
        await this.cache.delete(request);
      }
    }
  }
}

class MemoryMediaBackend extends MediaBackend {
  private readonly records = new Map<string, MediaRecord>();

  static async open() {
    return new MemoryMediaBackend();
  }

  async get(key: string) {
    return this.records.get(key)?.blob;
  }

  async put(record: MediaRecord) {
    this.records.set(record.key, record);
  }

  async delete(keys: string[]) {
    keys.forEach((key) => this.records.delete(key));
  }

  async deleteConversation(conversationId: string) {
    for (const [key, record] of this.records) {
      if (record.conversationId === conversationId) {
        this.records.delete(key);
      }
    }
  }
}

let backend: Promise<MediaBackend> | undefined;
const downloads = new Map<string, Promise<Blob | undefined>>();

function getBackend() {
  backend ??= IndexedDbMediaBackend.open()
    .catch(() => CacheMediaBackend.open())
    .catch(() => MemoryMediaBackend.open());
  return backend;
}

function originalUrl(url: string) {
  return url.split("?")[0];
}

export async function getLocalMedia(key: string) {
  try {
    return await (await getBackend()).get(key);
  } catch {
    return undefined;
  }
}

export async function saveLocalMedia(conversationId: string, key: string, blob: Blob) {
  try {
    await (await getBackend()).put({ key, conversationId, blob, createdAt: Date.now() });
    return true;
  } catch {
    return false;
  }
}

export async function deleteLocalMedia(keys: string[]) {
  if (!keys.length) {
    return;
  }
  try {
    await (await getBackend()).delete(keys);
  } catch {
    return;
  }
}

export async function deleteConversationMedia(conversationId: string) {
  try {
    await (await getBackend()).deleteConversation(conversationId);
  } catch {
    return;
  }
}

export function cacheRemoteMedia(conversationId: string, key: string, url: string) {
  let download = downloads.get(key);
  if (!download) {
    download = fetch(originalUrl(url), { credentials: "same-origin" })
      .then((response) => (response.ok ? response.blob() : undefined))
      .then(async (blob) => {
        if (!blob?.type.startsWith("image/")) {
          return undefined;
        }
        await saveLocalMedia(conversationId, key, blob);
        return blob;
      })
      .catch(() => undefined)
      .finally(() => downloads.delete(key));
    downloads.set(key, download);
  }
  return download;
}

export async function requestPersistentStorage() {
  if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
    await navigator.storage.persist();
  }
}
