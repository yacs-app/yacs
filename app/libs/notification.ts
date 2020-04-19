import * as config from "../config";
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
}

export const closeInstances = (key: string) => {
    if (instances.has(key)) {
        instances.get(key)?.forEach(n => n.close());
        instances.delete(key);
    }
}

export const send = (notify: INotification): Notification | void => {
    if (typeof Notification === "undefined" ||
        Notification.permission !== "granted") {
        return;
    }
    const notification = new Notification(notify.title, {
        icon, badge,
        body: notify.body,
    });
    
    notification.onclick = (e) => {
        if (notify.uri) {
            window.open(`${config.app.url}${notify.uri}`);
        } else {
            window.open(`${config.app.url}`);
        }
    }
    return notification;
};
// Browser notification.
// request permission on page load
document.addEventListener("DOMContentLoaded", () => {
    if (typeof Notification === "undefined") {
        return;
    }
    if (Notification.permission !== "granted") {
        Notification.requestPermission();
    }
});
