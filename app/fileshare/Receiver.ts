import Peer, { DataConnection } from "peerjs";
import { EventEmitter } from "events";
import peerFile from "peer-file";
import peerConfig from "./config";

interface Receiver {
    on(event: "open", listener: () => void): this;
    on(event: "disconnected", listener: () => void): this;
    on(event: "connect", listener: (connection: DataConnection) => void): this;
    on(event: "error", listener: (error: string) => void): this;

    on(event: "incoming", listener: (file: File) => void): this;
    on(event: 'progress', listener: (file: File, bytes: number) => void): this;
    on(event: 'complete', listener: (file: File) => void): this;
    on(event: "cancel", listener: (file: File) => void): this;
}

class Receiver extends EventEmitter {
    public readonly peer: Peer;
    connection?: DataConnection;
    receiver?: any;
    file?: File;

    public isActive = true;
    constructor(public readonly id: string) {
        super();
        const peer = this.peer = new Peer(peerConfig);
        peer.on("open", id => {
            console.log("peer open", id);
            this.emit("open");
            this.onOpenPeer();
        });
        peer.on("close", () => {
            this.emitError("peer closed");
        });
        peer.on("disconnected", () => {
            this.emit("disconnected");
            console.log("reconnecting");
        });
        peer.on("error", (err) => {
            console.log(err);
            this.emitError(err.message);
        });
    }
    private onOpenPeer() {
        const connection = this.connection = this.peer.connect(this.id, {
            reliable: true,
        });
        connection.on("open", () => {
            this.emit("connect", this.connection);
            this.openConnection(connection);
        });
        connection.on("error", err => {
            console.dir(err);
            this.emitError(err.message ?? err);
        });
        connection.on("close", () => {
            this.emitError("connection closed");
        });
    }
    openConnection(connection: DataConnection) {
        const receiver = this.receiver = peerFile.receive(connection);
        receiver.on("incoming", (file: any) => {
            this.file = file;
            receiver.accept(file) || receiver.reject(file);
            this.emit("incoming", file);
        });

        receiver.on("progress", (file: File, byte: number) => {
            this.emit("progress", file, byte);
        });

        receiver.on("complete", (file: any) => {
            this.isActive = false;
            this.emit("complete", file);
        });
        
        receiver.on("cancel", (file: any) => {
            this.isActive = false;
            this.emit("cancel", file);
        });
    }
    emitError(err: string) {
        if (!this.isActive) {
            return;
        }
        this.emit("error", err);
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
        this.isActive = false;
        this.receiver?.cancel(this.file);
        return this;
    }

    close() {
        this.connection?.close();
        this.peer.destroy();
        console.log("connection closed");
    }
}

export default Receiver;
