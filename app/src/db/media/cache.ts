import { MediaBackend } from "./backend";
import type { MediaRecord } from "./types";

const CACHE_PREFIX = "/__local-media/";
const CONVERSATION_HEADER = "x-conversation-id";

export class CacheMediaBackend extends MediaBackend {
  private constructor(private readonly cache: Cache) {
    super();
  }

  static async open() {
    if (!("caches" in window)) {
      throw new Error("Cache Storage is not available");
    }
    return new CacheMediaBackend(await caches.open(MediaBackend.storeName()));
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
