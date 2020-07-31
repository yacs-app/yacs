// * Only register a service worker if it's supported */
import Axios from "axios";
import { INotificationSetting } from "./store/user/types";

const isDev = process.env.NODE_ENV === "development";

const urlBase64ToUint8Array = (base64String: string) => {
    // eslint-disable-next-line no-mixed-operators
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
};

export const register = async () => {
    if (isDev) {
        // return;
    }
    if (!("serviceWorker" in navigator)) {
        return;
    }
    await navigator.serviceWorker.register("/service-worker.js");
};

export const subscribe = async (oldSubscription?: PushSubscription) => {
    if (!("serviceWorker" in navigator)) {
        return;
    }
    if (Notification.permission !== "granted") {
        return;
    }
    const serviceWorker = navigator.serviceWorker;
    // eslint-disable-next-line max-len
    const publicKey = process.env.WEBPUSH_PUBLIC_KEY
        || "BDyB9sRDgyanAQH06gCnTCjrHJmpuZUd7fUxXHgjRpnyTvWnQZxqK3kGlC8tcufLUZj659beeus_qNDOOkc1BNU";
    if (!publicKey) {
        return;
    }
    const registration = await serviceWorker.ready;
    const applicationServerKey = urlBase64ToUint8Array(publicKey);

    const existing = await registration.pushManager.getSubscription();
    if (existing && oldSubscription && existing.endpoint === oldSubscription.endpoint) {
        return;
    }
    const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
    if (subscription) {
        const { data } = await Axios.post<INotificationSetting>("/api/notification/subscribe", { subscription });
        return data;
    }
};

register();
