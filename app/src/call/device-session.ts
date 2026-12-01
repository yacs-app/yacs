/**
 * Device integration for an active call:
 * - Media Session: shows the call in the OS media controls (lock screen,
 *   notification shade, desktop media hub) with hang-up and mute buttons.
 * - Screen Wake Lock (helpers/wake-lock.ts): keeps the screen on while the call is connected.
 * Both are progressive: unsupported browsers simply skip them.
 */
import { acquireWakeLock } from "src/helpers/wake-lock";

interface CallSessionOptions {
  title: string;
  muted: boolean;
  onHangUp(): void;
  onToggleMute(): void;
}

// Video-conferencing actions aren't in every TS DOM lib yet.
type CallAction = MediaSessionAction | "hangup" | "togglemicrophone";

const noop = () => undefined;

function mediaSession() {
  return "mediaSession" in navigator ? navigator.mediaSession : undefined;
}

function setAction(action: CallAction, handler: MediaSessionActionHandler | null) {
  try {
    mediaSession()?.setActionHandler(action as MediaSessionAction, handler);
  } catch {
    // The browser doesn't support this action.
  }
}

/** Shows the call in the OS media controls until the returned function is called. */
function showInMediaControls({ title, muted, onHangUp, onToggleMute }: CallSessionOptions) {
  const session = mediaSession();
  if (!session) {
    return noop;
  }
  session.metadata = new MediaMetadata({
    title,
    artist: "YACS call",
    artwork: [{ src: "/logo-256.png", sizes: "256x256", type: "image/png" }],
  });
  setAction("hangup", onHangUp);
  setAction("togglemicrophone", onToggleMute);
  setCallMuted(muted);
  return () => {
    setAction("hangup", null);
    setAction("togglemicrophone", null);
    session.metadata = null;
  };
}

/** Starts the call's device integration; call the returned function when the call ends. */
export function startCallSession(options: CallSessionOptions): () => void {
  const hideMediaControls = showInMediaControls(options);
  const unlock = acquireWakeLock();
  return () => {
    hideMediaControls();
    // Also covers a call that ends before the wake lock was granted.
    void unlock.then((release) => release());
  };
}

export function setCallMuted(muted: boolean) {
  const session = mediaSession();
  if (session && "setMicrophoneActive" in session) {
    session.setMicrophoneActive(!muted).catch(noop);
  }
}
