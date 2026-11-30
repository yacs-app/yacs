// Background Sync for the message outbox, shared by the app and the service worker
// (sw.ts). Kept free of app imports so the service worker can bundle it.

/** Sync tag; the user id names the per-user IndexedDB holding the outbox. */
export const OUTBOX_SYNC_PREFIX = "outbox:";

/** Message the service worker posts to open windows: "flush your outbox now". */
export const FLUSH_OUTBOX = "flush-outbox";

export function outboxDatabase(userId: string) {
  return `yacs-messages-${userId}`;
}

interface SyncManager {
  register(tag: string): Promise<void>;
}

/**
 * Asks the browser to wake the service worker once connectivity returns, so
 * queued messages are relayed even if the app has been closed by then.
 * Chromium only; elsewhere the app's own retries (while open) still apply.
 */
export async function requestOutboxSync(userId: string) {
  if (!("serviceWorker" in navigator)) {
    return;
  }
  const registration = (await navigator.serviceWorker.getRegistration()) as
    | (ServiceWorkerRegistration & { sync?: SyncManager })
    | undefined;
  await registration?.sync?.register(`${OUTBOX_SYNC_PREFIX}${userId}`);
}
