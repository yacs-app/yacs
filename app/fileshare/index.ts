import { Receiver, Sender } from "webshare";
import { peerConfig } from "../src/config";

export const send = (id: string, file: File) => new Sender(peerConfig, file, id);
export const receive = (id: string) => new Receiver(peerConfig, id);

export default {
    send,
    receive,
};
