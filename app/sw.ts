/// <reference lib="WebWorker" />

declare const self: ServiceWorkerGlobalScope;
import { precacheAndRoute } from "workbox-precaching";
import { registerRoute } from "workbox-routing";
import { CacheFirst, StaleWhileRevalidate } from "workbox-strategies";
import { CacheableResponsePlugin } from "workbox-cacheable-response";
import { ExpirationPlugin } from "workbox-expiration";
import icon from "./src/assets/logo-512.png";
import badge from "./src/assets/logo-128.png";
import { SHARE_CACHE, SHARE_FILE_PREFIX } from "./src/share-target";
import { FLUSH_OUTBOX, OUTBOX_SYNC_PREFIX, outboxDatabase } from "./src/outbox-sync";
import { openDB } from "idb";
import { encodeEnvelopeSend, type AnyEnvelope } from "@yacs/dto/envelope";
import { PROTOBUF_CONTENT_TYPE } from "@yacs/dto/http";
import { MessageStatus } from "@yacs/dto/message";

interface NotificationPayload {
  title: string;
  data?: IMessagePayload | ICallPayload;
  body?: string;
}

interface ICallPayload {
  kind: "call" | "call-end";
  messageId: string;
  conversationId: string;
  uri: string;
  outcome?: "missed" | "declined" | "answered";
}

interface NotificationAction {
  action: string;
  title: string;
}

interface CallNotificationOptions extends NotificationOptions {
  actions?: NotificationAction[];
  renotify?: boolean;
  vibrate?: number[];
}

const CALL_VIBRATION = [500, 300, 500, 300, 500];

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    void self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Precache and route app shell
precacheAndRoute(self.__WB_MANIFEST);

// Cache media files with long expiration
registerRoute(
  /\/_media\//,
  new CacheFirst({
    cacheName: "media-cache",
    plugins: [
      new CacheableResponsePlugin({
        statuses: [0, 200],
      }),
      new ExpirationPlugin({
        maxEntries: 100,
        maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
        purgeOnQuotaError: true,
      }),
    ],
  }),
);

// Share target: the manifest posts shared text/images here. Files are parked in
// a cache and the app's /share page picks them up after the redirect.
registerRoute(
  ({ url, request }) => url.pathname === "/share" && request.method === "POST",
  async ({ request }) => {
    const form = await request.formData();
    const cache = await caches.open(SHARE_CACHE);
    for (const key of await cache.keys()) {
      await cache.delete(key);
    }
    const files = form.getAll("files").filter((file): file is File => file instanceof File && file.size > 0);
    await Promise.all(
      files.map((file, index) =>
        cache.put(
          `${SHARE_FILE_PREFIX}${index}`,
          new Response(file, { headers: { "Content-Type": file.type, "X-File-Name": encodeURIComponent(file.name) } }),
        ),
      ),
    );
    const target = new URL("/share", self.location.origin);
    for (const name of ["title", "text", "url"]) {
      const value = form.get(name);
      if (typeof value === "string" && value) {
        target.searchParams.set(name, value);
      }
    }
    if (files.length) {
      target.searchParams.set("files", String(files.length));
    }
    return Response.redirect(target.href, 303);
  },
  "POST",
);

// Cache static assets with stale-while-revalidate
registerRoute(
  /\.(?:js|css|woff2?|png|jpg|jpeg|gif|svg)$/,
  new StaleWhileRevalidate({
    cacheName: "static-assets",
    plugins: [
      new CacheableResponsePlugin({
        statuses: [0, 200],
      }),
      new ExpirationPlugin({
        maxEntries: 200,
        maxAgeSeconds: 7 * 24 * 60 * 60, // 7 days
        purgeOnQuotaError: true,
      }),
    ],
  }),
);

interface IMessagePayload {
  kind?: undefined;
  messageId: string;
  uri?: string;
}

function isCallPayload(data?: IMessagePayload | ICallPayload): data is ICallPayload {
  return data?.kind === "call" || data?.kind === "call-end";
}

function callTag(messageId: string) {
  return `call-${messageId}`;
}

async function hasVisibleClient() {
  const clientList = await self.clients.matchAll({ includeUncontrolled: true, type: "window" });
  return clientList.some((client) => client.visibilityState === "visible");
}

async function closeCallNotifications(messageId: string) {
  const notifications = await self.registration.getNotifications({ tag: callTag(messageId) });
  notifications.forEach((notification) => notification.close());
}

async function handleCall(title: string, data: ICallPayload) {
  if (data.kind === "call-end") {
    await closeCallNotifications(data.messageId);
    const options: CallNotificationOptions = { badge, icon, tag: callTag(data.messageId), data, silent: data.outcome !== "missed" };
    await self.registration.showNotification(title, options);
    return;
  }
  if (await hasVisibleClient()) {
    return;
  }
  const options: CallNotificationOptions = {
    badge,
    icon,
    body: "Incoming call",
    tag: callTag(data.messageId),
    renotify: true,
    requireInteraction: true,
    vibrate: CALL_VIBRATION,
    data,
    actions: [
      { action: "answer", title: "Answer" },
      { action: "decline", title: "Decline" },
    ],
  };
  await self.registration.showNotification(title, options);
}

async function declineCall(messageId: string) {
  await fetch(`/api/calls/${messageId}/reject`, { method: "POST", credentials: "include" });
}

async function openCall(data: ICallPayload, answer: boolean) {
  const clientList = await self.clients.matchAll({ includeUncontrolled: true, type: "window" });
  const client = clientList[0];
  if (client) {
    await client.focus();
    client.postMessage({ type: "call", uri: data.uri, messageId: data.messageId, answer });
    return;
  }
  const url = new URL(data.uri, self.location.origin);
  url.searchParams.set("call", data.messageId);
  if (answer) {
    url.searchParams.set("answer", "1");
  }
  await self.clients.openWindow(url.href);
}

function parseData(event: PushEvent) {
  if (!event.data) {
    return null;
  }
  const txt = event.data.text();
  if (!txt) {
    return null;
  }
  try {
    return JSON.parse(txt);
  } catch (err) {
    return { title: txt };
  }
}

async function handleNotification(payload: NotificationPayload) {
  if (isCallPayload(payload.data)) {
    return handleCall(payload.title, payload.data);
  }
  const n = await sendNotification(payload);
  if (payload.data && payload.data.messageId) {
    await updateMessage(payload.data);
  }
  return n;
}

async function updateMessage(data: IMessagePayload) {
  try {
    await fetch(`/api/messages/${data.messageId}`, {
      method: "PUT",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status: 2 }),
      credentials: "include",
    });
  } catch (err) {
    console.error(err);
  }
}

function chatTag(data?: IMessagePayload) {
  return data?.uri ? `chat:${data.uri}` : undefined;
}

// Home-screen icon badge: conversations with a pending message notification.
// The app sets the exact unread count itself while it is open (src/app/badge.ts).
async function syncBadge() {
  if (!("setAppBadge" in self.navigator)) {
    return;
  }
  const chats = (await self.registration.getNotifications()).filter((n) => (n.data as IMessagePayload | undefined)?.messageId);
  if (chats.length) {
    await self.navigator.setAppBadge(chats.length);
  } else {
    await self.navigator.clearAppBadge();
  }
}

async function sendNotification(payload: NotificationPayload) {
  const data = payload.data as IMessagePayload | undefined;
  const tag = chatTag(data);
  // One notification per conversation: a newer message replaces the older one and alerts again.
  const options: CallNotificationOptions = { badge, icon, data, tag, renotify: Boolean(tag) };
  await self.registration.showNotification(payload.title, options);
  await syncBadge();
}

interface NotificationClickData {
  uri?: string;
}

async function openURL(data: NotificationClickData) {
  const clientList = await self.clients.matchAll({ includeUncontrolled: true, type: "window" });
  const uri = data.uri || "/";
  for (const client of clientList) {
    if ("focus" in client) {
      await client.focus();
    }
    client.postMessage({ type: "redirect", uri });
    return;
  }
  const url = new URL(uri, self.location.origin).href;
  self.clients.openWindow(url);
  console.log("opened new window on: ", url);
  return;
}

self.addEventListener("notificationclick", function (e) {
  const notification = e.notification;
  const action = e.action;
  if (action === "close") {
    notification.close();
    e.waitUntil(syncBadge());
    return;
  }
  notification.close();
  const data = notification.data;
  if (isCallPayload(data) && data.kind === "call") {
    e.waitUntil(action === "decline" ? declineCall(data.messageId) : openCall(data, action === "answer"));
    return;
  }
  e.waitUntil(Promise.all([openURL(data || {}), syncBadge()]));
});

self.addEventListener("push", function (event) {
  let payload = parseData(event);
  if (!payload) {
    payload = {
      title: "New notification",
    };
  }
  event.waitUntil(handleNotification(payload));
});

// --- Background Sync: relay queued messages once the connection is back -----

interface SyncEvent extends ExtendableEvent {
  readonly tag: string;
}

interface OutboxEntry {
  id: string;
  envelope: AnyEnvelope;
  delivered: string[];
}

interface StoredStatus {
  _id: string;
  status: number;
}

/** Opens the app's message DB only if it already exists; opening a missing one would create it without its stores. */
async function openOutbox(userId: string) {
  const name = outboxDatabase(userId);
  const existing = await indexedDB.databases();
  if (!existing.some((db) => db.name === name)) {
    return undefined;
  }
  const db = await openDB(name);
  if (!db.objectStoreNames.contains("outbox") || !db.objectStoreNames.contains("messages")) {
    db.close();
    return undefined;
  }
  return db;
}

async function relay(entry: OutboxEntry) {
  const body = encodeEnvelopeSend({ envelope: entry.envelope, delivered: entry.delivered });
  const response = await fetch("/api/envelopes", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": PROTOBUF_CONTENT_TYPE },
    body: new Blob([body as Uint8Array<ArrayBuffer>]),
  });
  // 422: the server rejected it for good (as the app treats a socket rejection).
  if (!response.ok && response.status !== 422) {
    throw new Error(`Relay failed with ${response.status}`);
  }
}

async function flushOutbox(userId: string) {
  // An open window flushes itself (and can also use peer-to-peer); avoid sending twice.
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  if (windows.length) {
    windows.forEach((client) => client.postMessage({ type: FLUSH_OUTBOX }));
    return;
  }
  const db = await openOutbox(userId);
  if (!db) {
    return;
  }
  try {
    for (const entry of (await db.getAll("outbox")) as OutboxEntry[]) {
      await relay(entry); // Throws when offline again, so the browser retries the sync later.
      await db.delete("outbox", entry.id);
      if (entry.envelope.kind === "message") {
        const message = (await db.get("messages", entry.id)) as StoredStatus | undefined;
        if (message && message.status < MessageStatus.SENT) {
          await db.put("messages", { ...message, status: MessageStatus.SENT });
        }
      }
    }
  } finally {
    db.close();
  }
}

self.addEventListener("sync", (event) => {
  const { tag } = event as SyncEvent;
  if (tag.startsWith(OUTBOX_SYNC_PREFIX)) {
    (event as SyncEvent).waitUntil(flushOutbox(tag.slice(OUTBOX_SYNC_PREFIX.length)));
  }
});
