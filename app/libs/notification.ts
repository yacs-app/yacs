export const browser = (message: string) => {
    if (typeof Notification === "undefined" ||
        Notification.permission !== "granted") {
        return;
    }
    const notification = new Notification("BigRadar Message", {
        icon: "https://yacs.ga/logo.png",
        body: message,
    });
    notification.onclick = () => { window.open("https://yacs.ga"); }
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
