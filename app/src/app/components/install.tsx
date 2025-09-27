import { useEffect, useState } from "react";
import { Button, Alert } from "@yacs/ui";
import { EventEmitter } from "events";
import Axios from "axios";

let deferredPrompt: any = null;
const evt = new EventEmitter();
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  evt.emit("install", e);
});

window.addEventListener("appinstalled", async () => {
  await Axios.put("/api/profile", { isInstalled: true });
});

export default function AppInstall() {
  const [deferred, setDeferred] = useState<any>(deferredPrompt);
  useEffect(() => {
    evt.on("install", (e) => setDeferred(e));
  }, []);

  const handleInstall = async () => {
    if (await deferred.prompt()) {
      setDeferred(null);
    }
  };

  if (!deferred) {
    return null;
  }

  return (
    <Alert severity="success" action={<Button onClick={handleInstall}>Install</Button>}>
      You can install it, don&apos;t worry we won&apos;t consume your bandwidth.
    </Alert>
  );
}
