// * Only register a service worker if it's supported */
import Axios from "axios";
import { serviceWorkerEnabled } from "./config";
import { getClientConfig } from "./client-config";
import type { INotificationSetting } from "./profile/types";

function isSupported() {
  return serviceWorkerEnabled && "serviceWorker" in navigator;
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function register() {
  if (!isSupported()) {
    return;
  }
  await navigator.serviceWorker.register("/sw.js");
}

async function fetchVapidKey() {
  const { vapidPublicKey } = await getClientConfig();
  return urlBase64ToUint8Array(vapidPublicKey);
}

function isSameKey(current: ArrayBuffer | null, expected: Uint8Array) {
  if (!current) {
    return false;
  }
  const bytes = new Uint8Array(current);
  return bytes.length === expected.length && bytes.every((byte, index) => byte === expected[index]);
}

export async function subscribe(isSubscribed: boolean) {
  if (!isSupported()) {
    return;
  }
  if (Notification.permission !== "granted") {
    return;
  }
  const registration = await navigator.serviceWorker.ready;
  const applicationServerKey = await fetchVapidKey();
  const existing = await registration.pushManager.getSubscription();
  const isCurrent = Boolean(existing) && isSameKey(existing!.options.applicationServerKey, applicationServerKey);
  if (isSubscribed && isCurrent) {
    return;
  }
  if (existing && !isCurrent) {
    await existing.unsubscribe();
  }
  const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
  const { data } = await Axios.post<INotificationSetting>("/api/notification/subscribe", { subscription });
  return data;
}

register().catch((err) => console.log("Unable to register service worker", err.message));
