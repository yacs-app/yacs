// import * as config from "../config";
import icon from "../assets/logo-512.png";
import badge from "../assets/logo-128.png";

interface INotification {
    title: string;
    body?: string;
    uri?: string;
}
export const instances: Map<string, Notification[]> = new Map();
export const addInstance = (key: string, n: Notification) => {
    if (instances.has(key)) {
        instances.get(key)!.push(n);
    } else {
        instances.set(key, [n]);
    }
};

export const closeInstances = (key: string) => {
    if (instances.has(key)) {
        instances.get(key)?.forEach((n) => n.close());
        instances.delete(key);
    }
};

export const send = async (notify: INotification): Promise<void> => {
    if (typeof Notification === "undefined" || Notification.permission !== "granted") {
        return;
    }
    console.log("Pusing");
    const registration = await navigator.serviceWorker.ready;
    await registration.showNotification(notify.title, {
        icon,
        badge,
        body: notify.body,
        data: {
            uri: notify.uri
        }
    });
};
