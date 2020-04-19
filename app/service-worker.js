import { precacheAndRoute } from 'workbox-precaching';
import sound from "./assets/notification-sound.mp3";
const appUrl = "https://yacs.ga";
precacheAndRoute(self.__WB_MANIFEST);

self.addEventListener('push', function(event) {
	var payload = event.data ? event.data.text() : null;
	if(payload && typeof payload === 'string') {
	  try {
		payload = JSON.parse(payload);
	  } catch(e) {
		payload = {
		  title: payload
		}
	  }
	} else {
		payload = {
			title: 'New notification'
		}
	}
	payload.icon = `${appUrl}/logo.png`;
	event.waitUntil(handleNotification(payload));
});

const handleNotification = async (payload) => {
	const n = await sendNotification(payload);
	if (payload.data && payload.data.messageId) {
		await updateMessage(payload.data);
	}
	return n;
}

const updateMessage = (data) => {
	return fetch(`/api/messages/${data.messageId}`, {
		method: "PUT",
		headers: {
			'Accept': 'application/json',
			'Content-Type': 'application/json'
		},
		body: JSON.stringify({ status: 2 }),
		credentials: "include"
	}).catch(err => {
		// pass on error
	});
}

const sendNotification = (payload) => {
	return self.registration.showNotification(payload.title, {
		vibrate: [100, 50, 100],
		sound,
		body: payload.body,
		icon: payload.icon,
		data: payload.data
	});
}

self.addEventListener("notificationclick", function(e) {
	const notification = e.notification;
	const action = e.action;
	if (action === 'close') {
		notification.close();
		return;
	}
	const data = notification.data;
	if (data && data.uri) {
		clients.openWindow(`${appUrl}${data.uri}`);
	} else {
		clients.openWindow(`${appUrl}`);
	}
	notification.close();
});
