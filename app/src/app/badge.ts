import { store } from "src/store";

/**
 * Keeps the home-screen icon badge equal to the number of unread messages while
 * the app is running. When it is closed, the service worker badges new pushes
 * instead (sw.ts → syncBadge). Supported on iOS 16.4+ home-screen apps and
 * desktop Chromium; elsewhere this does nothing.
 */
export function syncAppBadge() {
  if (!("setAppBadge" in navigator)) {
    return;
  }
  let conversations = store.getState().conversation.data;
  let shown = -1;

  function update() {
    const unread = conversations.reduce((total, conversation) => total + conversation.unreads.length, 0);
    if (unread === shown) {
      return;
    }
    shown = unread;
    const done = unread ? navigator.setAppBadge(unread) : navigator.clearAppBadge();
    done.catch(() => undefined);
  }

  update();
  store.subscribe(() => {
    const next = store.getState().conversation.data;
    if (next !== conversations) {
      conversations = next;
      update();
    }
  });
}
