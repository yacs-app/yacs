import { store } from "src/store";
import { authenticate } from "src/auth/service";
import { Types, UPDATE_USER } from "src/auth/types";
import { register, subscribe } from "src/service-worker-register";
import { updateConversation } from "src/conversation/refresh";
import { auth, isStartedFromCache } from "./service";
import { clearSessionCache, writeConversations, writeSession } from "./session-cache";
import { requestPersistentStorage } from "src/db/media-store";
import { syncAppBadge } from "./badge";

const PERSIST_DELAY = 1000;

function persistState() {
  let { conversation, auth: session } = store.getState();
  let timer: ReturnType<typeof setTimeout> | undefined;
  store.subscribe(() => {
    const state = store.getState();
    if (state.conversation === conversation && state.auth === session) {
      return;
    }
    conversation = state.conversation;
    session = state.auth;
    clearTimeout(timer);
    timer = setTimeout(() => {
      writeConversations(auth.user._id, conversation.data);
      if (session.user && session.device) {
        writeSession({ token: auth.token, user: session.user, device: session.device });
      }
    }, PERSIST_DELAY);
  });
}

async function revalidateSession() {
  const fresh = await authenticate();
  if (fresh.user._id !== auth.user._id) {
    clearSessionCache();
    location.reload();
    return false;
  }
  auth.token = fresh.token;
  store.dispatch({ type: UPDATE_USER, payload: fresh.user });
  store.dispatch({ type: Types.UPDATE_DEVICE, payload: fresh.device });
  return true;
}

async function subscribeNotifications() {
  const notificationSetting = await subscribe(Boolean(store.getState().auth.device?.notification));
  if (notificationSetting) {
    store.dispatch({ type: UPDATE_USER, payload: { notificationSetting } });
  }
}

export function startBackgroundSync() {
  persistState();
  syncAppBadge();
  requestPersistentStorage().catch(() => undefined);
  register({ isBusy: () => store.getState().call.active }).catch((err) => console.warn("Unable to register service worker", err));
  if (isStartedFromCache) {
    revalidateSession()
      .then((valid) => (valid ? updateConversation() : undefined))
      .catch((err) => console.warn("Working offline, using cached session", err));
  }
  subscribeNotifications().catch((err) => console.warn("Unable to subscribe to notifications", err));
}
