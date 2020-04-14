import render from "./render";
import serviceWorker from "./service-worker-register";

serviceWorker();
const app = document.createElement("div");
document.body.appendChild(app);
app.id = "app";
let deferredPrompt: any;
window.addEventListener('beforeinstallprompt', e => {
	console.log('beforeinstallprompt Event fired');
	e.preventDefault();
	// Stash the event so it can be triggered later.
	deferredPrompt = e;
	return false;
});
  // When you want to trigger prompt:
if (deferredPrompt) {
	deferredPrompt.prompt();
	deferredPrompt.userChoice.then((choice: any) => {
		console.log(choice);
	});
	deferredPrompt = null;
}
render(app);
