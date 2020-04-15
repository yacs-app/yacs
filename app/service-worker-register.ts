// * Only register a service worker if it's supported */
import Axios from "axios";
const urlBase64ToUint8Array = (base64String: string) => {
	const padding = '='.repeat((4 - base64String.length % 4) % 4);
	const base64 = (base64String + padding)
	  .replace(/\-/g, '+')
	  .replace(/_/g, '/');
  
	const rawData = window.atob(base64);
	const outputArray = new Uint8Array(rawData.length); /* global Uint8Array */
  
	for (let i = 0; i < rawData.length; ++i) {
	  outputArray[i] = rawData.charCodeAt(i);
	}
	return outputArray;
  }
  
  
export const register = async (subs?: PushSubscription) => {
	if (!('serviceWorker' in navigator)) {
		return;
	}
	const registration = await navigator.serviceWorker.register('/service-worker.js');
	const publicKey = process.env.WEBPUSH_PUBLIC_KEY || "BDyB9sRDgyanAQH06gCnTCjrHJmpuZUd7fUxXHgjRpnyTvWnQZxqK3kGlC8tcufLUZj659beeus_qNDOOkc1BNU";
	if (!publicKey) {
		return;
	}
	if (subs) {
		return;
	}
	const applicationServerKey = urlBase64ToUint8Array(publicKey);
	const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
	if(subscription) {
		console.log("sending subscription");
		await Axios.post("/api/notification/subscribe", { subscription });
	}
}
