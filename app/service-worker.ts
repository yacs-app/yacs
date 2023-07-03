/// <reference lib="WebWorker" />
declare const self: ServiceWorkerGlobalScope;
import { precacheAndRoute } from "workbox-precaching";
import { registerRoute } from "workbox-routing";
import { CacheFirst, NetworkFirst } from "workbox-strategies";
import { CacheableResponsePlugin } from "workbox-cacheable-response";
import icon from "./assets/logo-512.png";
import badge from "./assets/logo-128.png";

interface NotificationPayload {
    title: string;
    data?: IMessagePayload;
    body?: any;
}

precacheAndRoute(self.__WB_MANIFEST);
registerRoute(new RegExp("/media/"), new CacheFirst());

registerRoute(
    /\/me$|\/conversations/,
    new NetworkFirst({
        plugins: [
            new CacheableResponsePlugin({
                statuses: [200],
            }),
        ],
    })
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
    console.log("triggering notification", payload);
    const data = await self.registration.showNotification(payload.title, {
        vibrate: [100, 50, 100],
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
