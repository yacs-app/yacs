import { precacheAndRoute } from 'workbox-precaching';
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
	if (payload.data && payload.data.messageId) {
		fetch({
			url: `/api/messages/${payload.data.messageId}`,
			method: "PUT",
			data: { status: 2 },
			credentials: true
		}).then(() => {
			// nothing;
		});
	}
	event.waitUntil(
		self.registration.showNotification(payload.title, {
			vibrate: [100, 50, 100],
			body: payload.body,
			icon: payload.icon,
			data: payload.data
		})
	);
});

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
