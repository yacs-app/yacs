import Sender from "./Sender";
import Receiver from "./Receiver";
import config from "./config";
import Peer from "peerjs";
let peer: Peer;
(window as any).openPeer = (id ?: string) => {
    peer = new Peer(id, config);
    peer.on("open", i => {
        console.log("peer open", i);
    });
    peer.on("connection", connection => {
        console.log("new connection", connection.label);
    });
    peer.on("error", err => {
        console.error("PEER", err);
    });
    peer;
}

(window as any).connect = (id: string) => {
    const c = peer?.connect(id);
    c.on("open", () => {
        console.log("connection open", c.label);
    })
    c.on("close", () => {
        console.log("connection close");
    })
    return c;
}

const send = (id: string, file: File) => {
    return new Sender(id, file);
}
const receive = (id: string) => {
    return new Receiver(id);
}

export default {
    send, receive
};
