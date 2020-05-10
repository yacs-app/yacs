import Receiver from "../webshare/src/Receiver";
import Sender from "../webshare/src/Sender";

const send = (id: string, file: File) => {
    return new Sender(id, file);
}
const receive = (id: string) => {
    return new Receiver(id);
}

export default {
    send, receive
};
