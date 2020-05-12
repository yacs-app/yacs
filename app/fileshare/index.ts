import Receiver from "webshare/src/Receiver";
import Sender from "webshare/src/Sender";
import peerConfig from "./config";
export const send = (id: string, file: File) => {
    return new Sender(peerConfig, file, id);
}
export const receive = (id: string) => {
    return new Receiver(peerConfig, id);
}

export default {
    send, receive
};
