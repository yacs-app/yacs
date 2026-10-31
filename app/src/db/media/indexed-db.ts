import { openDB, type IDBPDatabase } from "idb";
import { MediaBackend } from "./backend";
import type { MediaDB, MediaRecord } from "./types";

export class IndexedDbMediaBackend extends MediaBackend {
  private constructor(private readonly db: IDBPDatabase<MediaDB>) {
    super();
  }

  static async open() {
    const db = await openDB<MediaDB>(MediaBackend.storeName(), 1, {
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
