import { useEffect, useState } from "react";
import { Button, Alert } from "src/components/ui";
import axios from "axios";

let deferredPrompt: any = null;
const installEvents = new EventTarget();
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  installEvents.dispatchEvent(new CustomEvent("install", { detail: e }));
});

window.addEventListener("appinstalled", async () => {
  await axios.put("/api/profile", { isInstalled: true });
});

export function AppInstall() {
  const [deferred, setDeferred] = useState<any>(deferredPrompt);
  useEffect(() => {
    function handleInstall(event: Event) {
      setDeferred((event as CustomEvent).detail);
    }
    installEvents.addEventListener("install", handleInstall);
    return () => installEvents.removeEventListener("install", handleInstall);
  }, []);

  async function handleInstall() {
    if (await deferred.prompt()) {
      setDeferred(null);
    }
  }

  if (!deferred) {
    return null;
  }

  return (
    <Alert severity="success" action={<Button onClick={handleInstall}>Install</Button>}>
      You can install it, don&apos;t worry we won&apos;t consume your bandwidth.
    </Alert>
  );
}
