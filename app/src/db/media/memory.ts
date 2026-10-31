import { MediaBackend } from "./backend";
import type { MediaRecord } from "./types";

export class MemoryMediaBackend extends MediaBackend {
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
