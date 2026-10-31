import { auth } from "src/app/service";
import type { MediaRecord } from "./types";

export abstract class MediaBackend {
  protected static storeName() {
    return `yacs-media-${auth.user._id}`;
  }

  abstract get(key: string): Promise<Blob | undefined>;
  abstract put(record: MediaRecord): Promise<void>;
  abstract delete(keys: string[]): Promise<void>;
  abstract deleteConversation(conversationId: string): Promise<void>;
}
