import React, { useEffect, useState } from "react";
import Button from "@material-ui/core/Button";
import Alert from "@material-ui/lab/Alert";
import { EventEmitter } from "events";

let deferredPrompt: any = null;
const evt = new EventEmitter();
window.addEventListener("beforeinstallprompt", (e) => {
	deferredPrompt = e;
	evt.emit("install", e);
});


export default () => {
	const [ deferred, setDeferred ] = useState<any>(deferredPrompt);
	useEffect(() => {
		evt.on("install", (e) => setDeferred(e));
	}, []);
	
	const handleInstall = async () => {
		if (await deferred.prompt()) {
			setDeferred(null);
		}
	}
	
	if (!deferred) {
		return null;
	}
	
	return (
		<Alert action={<Button onClick={handleInstall}>Install</Button>}>
			You can install it, don't worry we won't consume your bandwidth.
		</Alert>
	)
}
