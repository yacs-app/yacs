import Receiver from "webshare/src/Receiver";
import Sender from "webshare/src/Sender";
import peerConfig from "./config";
const send = (id: string, file: File) => {
    return new Sender(peerConfig, file, id);
}
const receive = (id: string) => {
    return new Receiver(peerConfig, id);
}

export default {
    send, receive
};
