// * Only register a service worker if it's supported */
import axios from "axios";
import { ONE_HOUR } from "@yacs/utils/time";
import { serviceWorkerEnabled } from "./config";
import { getClientConfig } from "./client-config";
import type { INotificationSetting } from "./profile/types";

function isSupported() {
  return serviceWorkerEnabled && "serviceWorker" in navigator;
}

export function isPushAvailable() {
  return isSupported() && "PushManager" in window;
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

const UPDATE_CHECK_INTERVAL = ONE_HOUR;
const BUSY_RETRY_DELAY = 5000;

export interface UpdateOptions {
  isBusy(): boolean;
}

function activate(worker: ServiceWorker | null) {
  worker?.postMessage({ type: "SKIP_WAITING" });
}

export async function register({ isBusy }: UpdateOptions) {
  if (!isSupported()) {
    return;
  }
  const hadController = Boolean(navigator.serviceWorker.controller);
  const registration = await navigator.serviceWorker.register("/sw.js");
  activate(registration.waiting);
  registration.addEventListener("updatefound", () => {
    const worker = registration.installing;
    worker?.addEventListener("statechange", () => {
      if (worker.state === "installed" && navigator.serviceWorker.controller) {
        activate(worker);
      }
    });
  });
  let reloading = false;
  function reloadWhenIdle() {
    if (reloading || !hadController) {
      return;
    }
    if (isBusy()) {
      setTimeout(reloadWhenIdle, BUSY_RETRY_DELAY);
      return;
    }
    reloading = true;
    location.reload();
  }
  navigator.serviceWorker.addEventListener("controllerchange", reloadWhenIdle);
  const checkForUpdate = () => registration.update().catch(() => undefined);
  setInterval(checkForUpdate, UPDATE_CHECK_INTERVAL);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      void checkForUpdate();
    }
  });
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
  const { data } = await axios.post<INotificationSetting>("/api/notification/subscribe", { subscription });
  return data;
}
