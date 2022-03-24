import { IMessage } from "../message/message.interface";
import store from "../store";
import tonePath from "./assets/chat-sound.mp3";
const tone = new Audio(tonePath);
export function notificationBell() {
    tone.play();
}
