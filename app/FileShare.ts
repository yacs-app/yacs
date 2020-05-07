import Peer, { DataConnection } from "peerjs";
import { EventEmitter } from "events";
import * as peerFile from "peer-file";
const isDev = process.env.NODE_ENV === "development";

const iceServers = [
    { url: "stun:stun.l.google.com:19302" },
    { url: "stun:stun1.l.google.com:19302" },
    { url: "stun:stun2.l.google.com:19302" },
    { url: "stun:stun3.l.google.com:19302" },
    // { url: "stun:stun4.l.google.com:19302" },
    // { url: "stun:stun01.sipphone.com" },
    // { url: "stun:stun.ekiga.net" },
    // { url: "stun:stun.fwdnet.net" },
    // { url: "stun:stun.ideasip.com" },
    // { url: "stun:stun.iptel.org" },
    // { url: "stun:stun.rixtelecom.se" },
    // { url: "stun:stun.schlund.de" },
    // { url: "stun:stunserver.org" },
    // { url: "stun:stun.softjoys.com" },
    // { url: "stun:stun.voiparound.com" },
    // { url: "stun:stun.voipbuster.com" },
    // { url: "stun:stun.voipstunt.com" },
    // { url: "stun:stun.voxgratia.org" },
    // { url: "stun:stun.xten.com" },
    // { url: 'turn:homeo@turn.bistri.com:80', credential: 'homeo' }
];

const peerConfig = isDev ? {
    host: "localhost",
    port: 4337,
    path: "/app",
    config: {iceServers}
} : {
    host: "yacs.ga",
    port: 443,
    path: "/app",
    config: {iceServers}
}


class Sender extends EventEmitter {
    peer: Peer;
    sender: any;
    connection?: DataConnection;
    constructor(private readonly id: string, private readonly file: File) {
        super();
        const peer = this.peer = new Peer(peerConfig as any);
        peer.on("close", () => {
            this.emit("error", "peer closed");
        });
        peer.on("disconnected", () => {
            this.emit("error", "peer disconnected");
        });
        peer.on("open", id => {
            console.log("Sending peer open: ", id, peerConfig);
            this.onOpenPeer()
        });
    }

    private onOpenPeer() {
        console.log("connecting to: ", this.id);
        const connection = this.connection = this.peer.connect(this.id, {
            reliable: true
        });
        connection.on("open", () => this.openConnection());
        connection.on("error", err => {
            this.emit("error", err.message ?? err);
        });
        connection.on("close", () => {
            console.log("cancelling on close");
            this.cancel();
            this.emit("error", "connection closed");
        });
    }

    openConnection() {
        console.log("sending connection open", this.connection?.label);
        this.emit("openconnection", this.connection);
        const sender = this.sender = peerFile.send(this.connection, this.file);
        sender.on("progress", (progress: number) => {
            console.log("progress", progress);
            this.emit("progress", this.file, progress);
        });
        sender.on("reject", () => {
            this.emit("reject");
        });

        sender.on("complete", () => {
            this.emit("complete", this.file);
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
}

class Receiver extends EventEmitter {
    public readonly peer: Peer;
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
                this.emit("error", "connection closed");
            });
            connection.on("error", err => {
                this.emit("error", err.message ?? err);
            });
            connection.on("open", () => this.openConnection(connection));
        });
        peer.on("close", () => {
            this.emit("error", "peer closed");
        });
        peer.on("disconnected", () => {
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
