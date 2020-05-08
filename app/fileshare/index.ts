import Sender from "./Sender";
import Receiver from "./Receiver";

const send = (id: string, file: File) => {
    return new Sender(id, file);
}
const receive = (id: string) => {
    return new Receiver(id);
}

export default {
    send, receive
};
