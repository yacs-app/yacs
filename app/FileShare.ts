import Peer, { DataConnection } from "peerjs";
import { EventEmitter } from "events";
import * as peerFile from "peer-file";
const isDev = process.env.NODE_ENV === "development";

const iceServers = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun3.l.google.com:19302" },
    { urls: "stun:stun4.l.google.com:19302" },
    // { urls: "stun:stun01.sipphone.com" },
    // { urls: "stun:stun.ekiga.net" },
    // { urls: "stun:stun.fwdnet.net" },
    // { urls: "stun:stun.ideasip.com" },
    // { urls: "stun:stun.iptel.org" },
    // { urls: "stun:stun.rixtelecom.se" },
    // { urls: "stun:stun.schlund.de" },
    // { urls: "stun:stunserver.org" },
    // { urls: "stun:stun.softjoys.com" },
    // { urls: "stun:stun.voiparound.com" },
    // { urls: "stun:stun.voipbuster.com" },
    // { urls: "stun:stun.voipstunt.com" },
    // { urls: "stun:stun.voxgratia.org" },
    // { urls: "stun:stun.xten.com" },
    // { urls: 'turn:homeo@turn.bistri.com:80', credential: 'homeo', username: "homeo" }
];

const peerConfig = isDev ? {
    host: "localhost",
    port: 4337,
    path: "/app",
} : {
    host: "yacs.ga",
    port: 443,
    path: "/app",
}


class Sender extends EventEmitter {
    peer: Peer;
    sender: any;
    connection?: DataConnection;
    public hasCompleted = false;
    constructor(private readonly id: string, private readonly file: File) {
        super();
        const peer = this.peer = new Peer(peerConfig);
        peer.on("close", () => {
            if (this.hasCompleted) {
                return;
            }
            this.emit("error", "peer closed");
        });
        peer.on("disconnected", () => {
            if (this.hasCompleted) {
                return;
            }
            this.emit("error", "peer disconnected");
        });
        peer.on("open", id => {
            console.log("Sending peer open: ", id);
            this.onOpenPeer()
        });
    }

    private onOpenPeer() {
        console.log("connecting to: ", this.id);
        const connection = this.connection = this.peer.connect(this.id, {
            reliable: true,
        });
        connection.on("open", () => {
            this.emit("openconnection", this.connection);
            setTimeout(() => {
                this.openConnection()
            }, 2 * 1000);
        });
        connection.on("error", err => {
            this.emit("error", err.message ?? err);
        });
        connection.on("close", () => {
            if (this.hasCompleted) {
                return;
            }
            console.log("cancelling on close");
            this.cancel();
            this.emit("error", "connection closed");
        });
    }

    openConnection() {
        console.log("sending connection open", this.connection?.label);
        const sender = this.sender = peerFile.send(this.connection, this.file);
        sender.on("progress", (progress: number) => {
            this.emit("progress", this.file, progress);
        });
        sender.on("reject", () => {
            this.emit("reject");
        });
        sender.on("complete", () => {
            this.hasCompleted = true;
            this.emit("complete", this.file);
        });
        sender.on("accept", () => {
            this.emit("accept");
        });
    }

    pause() {
        this.sender?.pause();
        return this;
    }
    resume() {
        this.sender?.resume();
        return this;
    }
    cancel() {
        this.sender?.cancel();
        return this;
    }
}

interface Sender {
    on(event: "openconnection", listener: (connection: DataConnection) => void): this;
    on(event: "error", listener: (error: string) => void): this;

    on(event: 'progress', listener: (file: File, bytes: number) => void): this;
    on(event: 'complete', listener: (file: File) => void): this;
    on(event: "cancel", listener: () => void): this;
    on(event: "reject", listener: () => void): this;
    on(event: "accept", listener: () => void): this;
}

class Receiver extends EventEmitter {
    public readonly peer: Peer;
    public hasCompleted = false;
    receiver?: any;
    file?: File;
    constructor(public readonly id: string) {
        super();
        const peer = this.peer = new Peer(id, peerConfig as any);
        peer.on("open", id => {
            console.log("receiving peer open: ", id);
        });
        peer.on("connection", connection => {
            console.log("receiving connection: ", connection.label);
            connection.on("close", () => {
                if (this.hasCompleted) {
                    return;
                }
                this.emit("error", "connection closed");
            });
            connection.on("error", err => {
                this.emit("error", err.message ?? err);
            });
            connection.on("open", () => this.openConnection(connection));
        });
        peer.on("close", () => {
            if (this.hasCompleted) {
                return;
            }
            this.emit("error", "peer closed");
        });
        peer.on("disconnected", () => {
            if (this.hasCompleted) {
                return;
            }
            this.emit("error", "peer disconnected");
        });
        peer.on("error", (err) => {
            this.emit("error", err.message ?? err);
        });
    }

    openConnection(connection: DataConnection) {
        console.log("receving connection open");
        this.emit("openconnection", connection);
        const receiver = this.receiver = peerFile.receive(connection);

        receiver.on("incoming", (file: any) => {
            this.file = file;
            console.log("Incoming file", file.name);
            receiver.accept(file) || receiver.reject(file);
            this.emit("incoming", file);
        });

        receiver.on("progress", (file: File, byte: number) => {
            this.emit("progress", file, byte);
        });

        receiver.on("complete", (file: any) => {
            this.hasCompleted = true;
            this.emit("complete", file);
        });
        
        receiver.on("cancel", (file: any) => {
            this.emit("cancel", file);
        });
    }

    pause() {
        this.receiver?.pause(this.file);
        return this;
    }

    resume() {
        this.receiver?.resume(this.file);
        return this;
    }

    cancel() {
        this.receiver?.cancel(this.file);
        return this;
    }
}

interface Receiver {
    // emit(emit: "openconnection", connection: DataConnection): this;
    // emit(emit: "error", err: string): this;
    // emit(event: "incoming", file: File): this;
    // emit(event: string, ...listeners: any[]): this;
    // emit(event: 'progress', file: File, bytes: number): this;
    // emit(event: 'complete', file: File): this;
    // emit(event: "cancel", file: File): this;
    
    on(event: "openconnection", listener: (connection: DataConnection) => void): this;
    on(event: "error", listener: (error: string) => void): this;

    on(event: "incoming", listener: (file: File) => void): this;
    on(event: 'progress', listener: (file: File, bytes: number) => void): this;
    on(event: 'complete', listener: (file: File) => void): this;
    on(event: "cancel", listener: (file: File) => void): this;
}

export const send = (id: string, file: File) => {
    return new Sender(id, file);
}
export const receive = (id: string) => {
    return new Receiver(id);
}
