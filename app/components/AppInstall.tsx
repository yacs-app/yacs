import React, { useEffect, useState } from "react";
import Button from "@material-ui/core/Button";
import Alert from "@material-ui/lab/Alert";
import { EventEmitter } from "events";
import Axios from "axios";

let deferredPrompt: any = null;
const evt = new EventEmitter();
window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    evt.emit("install", e);
});

window.addEventListener('appinstalled', (evt) => {
    Axios.put("/api/profile", { isInstalled: true }).then(({ data: installed }) => {
        console.log("App is installed", installed);
    });
});

export default () => {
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
        <Alert action={<Button onClick={handleInstall}>Install</Button>}>
            You can install it, don't worry we won't consume your bandwidth.
        </Alert>
    );
};
