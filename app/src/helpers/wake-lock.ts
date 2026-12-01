const noop = () => undefined;

/**
 * Keeps the screen on until the returned `unlock` is called:
 *
 *   const unlock = await acquireWakeLock();
 *   // …
 *   unlock();
 *
 * The browser drops the lock whenever the page is hidden; it is taken again
 * when the page becomes visible. Resolves to a no-op where unsupported.
 */
export async function acquireWakeLock(): Promise<() => void> {
  if (!("wakeLock" in navigator)) {
    return noop;
  }
  let sentinel: WakeLockSentinel | undefined;
  let unlocked = false;

  async function lock() {
    if (unlocked || sentinel || document.visibilityState !== "visible") {
      return;
    }
    try {
      const next = await navigator.wakeLock.request("screen");
      if (unlocked) {
        await next.release();
        return;
      }
      sentinel = next;
      next.addEventListener("release", () => {
        sentinel = undefined;
      });
    } catch {
      // Denied, e.g. battery saver; carry on without it.
    }
  }

  const relock = () => void lock();
  document.addEventListener("visibilitychange", relock);
  await lock();

  return () => {
    unlocked = true;
    document.removeEventListener("visibilitychange", relock);
    sentinel?.release().catch(noop);
    sentinel = undefined;
  };
}
