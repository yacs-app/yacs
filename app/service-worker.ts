/// <reference lib="WebWorker" />

declare const self: ServiceWorkerGlobalScope;
import { precacheAndRoute } from "workbox-precaching";
import { registerRoute } from "workbox-routing";
import { CacheFirst, NetworkFirst, StaleWhileRevalidate } from "workbox-strategies";
import { CacheableResponsePlugin } from "workbox-cacheable-response";
import { ExpirationPlugin } from "workbox-expiration";
import icon from "./src/assets/logo-512.png";
import badge from "./src/assets/logo-128.png";

interface NotificationPayload {
  title: string;
  data?: IMessagePayload;
  body?: any;
}

// Precache and route app shell
precacheAndRoute(self.__WB_MANIFEST);

// Cache media files with long expiration
registerRoute(
  /\/media\//,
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

// Cache API responses with network-first strategy
registerRoute(
  /\/api\/(me|conversations|messages)/,
  new NetworkFirst({
    cacheName: "api-cache",
    plugins: [
      new CacheableResponsePlugin({
        statuses: [200],
      }),
      new ExpirationPlugin({
        maxEntries: 50,
        maxAgeSeconds: 5 * 60, // 5 minutes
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

// Cache Google Fonts
registerRoute(
  /^https:\/\/fonts\.googleapis\.com/,
  new StaleWhileRevalidate({
    cacheName: "google-fonts-stylesheets",
  }),
);

registerRoute(
  /^https:\/\/fonts\.gstatic\.com/,
  new CacheFirst({
    cacheName: "google-fonts-webfonts",
    plugins: [
      new CacheableResponsePlugin({
        statuses: [0, 200],
      }),
      new ExpirationPlugin({
        maxEntries: 30,
        maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
        purgeOnQuotaError: true,
      }),
    ],
  }),
);

interface IMessagePayload {
  messageId: string;
  uri?: string;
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

const sendNotification = async (payload: NotificationPayload) => {
  const data = await self.registration.showNotification(payload.title, {
    badge,
    icon,
    // body: payload.body,
    // data: payload.data,
  });
  console.log({ data });
};

async function openURL(data: any) {
  const clientList = await self.clients.matchAll({ includeUncontrolled: true, type: "window" });
  const uri = data.uri || "/";
  for (const client of clientList) {
    if ("focus" in client) {
      await client.focus();
    }
    client.postMessage({ type: "redirect", uri });
    return;
  }
  const url = new URL(uri, location.host).href;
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
