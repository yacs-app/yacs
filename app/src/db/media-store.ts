import { once } from "src/helpers/once";
import type { MediaBackend } from "./media/backend";
import { IndexedDbMediaBackend } from "./media/indexed-db";
import { CacheMediaBackend } from "./media/cache";
import { MemoryMediaBackend } from "./media/memory";

const downloads = new Map<string, Promise<Blob | undefined>>();

const getBackend = once.cached(
  (): Promise<MediaBackend> =>
    IndexedDbMediaBackend.open()
      .catch(() => CacheMediaBackend.open())
      .catch(() => MemoryMediaBackend.open()),
);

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
