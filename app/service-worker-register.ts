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
  
  
export default async () => {
	if (!('serviceWorker' in navigator)) {
		return;
	}
	const registration = await navigator.serviceWorker.register('/service-worker.js');
	const publicKey = process.env.WEBPUSH_PUBLIC_KEY || "BDyB9sRDgyanAQH06gCnTCjrHJmpuZUd7fUxXHgjRpnyTvWnQZxqK3kGlC8tcufLUZj659beeus_qNDOOkc1BNU";
	if (!publicKey) {
		return;
	}
	console.log("worker");
	const applicationServerKey = urlBase64ToUint8Array(publicKey);
	let subscription = await registration.pushManager.getSubscription();
	if (subscription) {
		console.log("Service worker already subscribe, Skipping");
		return;
	}
	subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
	if(subscription) {
		console.log("sending subscription");
		await Axios.post("/api/notification/subscribe", { subscription });
	}
}
