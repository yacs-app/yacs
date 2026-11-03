/// <reference lib="WebWorker" />

declare const self: ServiceWorkerGlobalScope;
import { precacheAndRoute } from "workbox-precaching";
import { registerRoute } from "workbox-routing";
import { CacheFirst, StaleWhileRevalidate } from "workbox-strategies";
import { CacheableResponsePlugin } from "workbox-cacheable-response";
import { ExpirationPlugin } from "workbox-expiration";
import icon from "./src/assets/logo-512.png";
import badge from "./src/assets/logo-128.png";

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

async function sendNotification(payload: NotificationPayload) {
  const data = await self.registration.showNotification(payload.title, {
    badge,
    icon,
    // body: payload.body,
    data: payload.data,
  });
  console.log({ data });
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
    return;
  }
  notification.close();
  const data = notification.data;
  if (isCallPayload(data) && data.kind === "call") {
    e.waitUntil(action === "decline" ? declineCall(data.messageId) : openCall(data, action === "answer"));
    return;
  }
  e.waitUntil(openURL(data || {}));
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
