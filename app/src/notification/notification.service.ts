import tonePath from "./assets/chat-sound.mp3";
const tone = new Audio(tonePath);
export function notificationBell() {
    tone.play();
}
