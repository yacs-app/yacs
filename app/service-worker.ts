import { precacheAndRoute } from "workbox-precaching";
import { registerRoute } from "workbox-routing";
import { CacheFirst, NetworkFirst } from "workbox-strategies";
import { CacheableResponsePlugin } from "workbox-cacheable-response";
import sound from "./src/notification/assets/notification-sound.mp3";
import icon from "./assets/logo-512.png";
import badge from "./assets/logo-128.png";

// @ts-ignore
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

self.addEventListener("push", function (event: any) {
    var payload = event.data ? event.data.text() : null;
    if (payload && typeof payload === "string") {
        try {
            payload = JSON.parse(payload);
        } catch (e) {
            payload = {
                title: payload,
            };
        }
    } else {
        payload = {
            title: "New notification",
        };
    }
    event.waitUntil(handleNotification(payload));
});

const handleNotification = async (payload: any) => {
    const n = await sendNotification(payload);
    if (payload.data && payload.data.messageId) {
        await updateMessage(payload.data);
    }
    return n;
};

const updateMessage = (data: any) => {
    return fetch(`/api/messages/${data.messageId}`, {
        method: "PUT",
        headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: 2 }),
        credentials: "include",
    }).catch((err) => {
        // pass on error
    });
};

const sendNotification = (payload: any) => {
    // @ts-ignore
    return self.registration.showNotification(payload.title, {
        vibrate: [100, 50, 100],
        sound,
        badge,
        icon,
        body: payload.body,
        data: payload.data,
    });
};

self.addEventListener("notificationclick", function (e: any) {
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

const openURL = async (data: any) => {
    // @ts-ignore
    const allClients = await self.clients.matchAll({ includeUncontrolled: true });
    const uri = data.uri || "/";
    for (const client of allClients) {
        await client.focus();
        console.log("Client found, redirecting to ", uri);
        client.postMessage({ type: "redirect", uri });
        return;
    }
    // @ts-ignore
    const url = new URL(uri, location).href;
    console.log("opening new window on: ", url);
    // @ts-ignore
    clients.openWindow(url);
    console.log("opened new window on: ", url);
    return;
};
