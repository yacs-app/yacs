import { EventEmitter } from "events";
import Peer, { DataConnection } from "peerjs";
import * as peerFile from "peer-file";
import peerConfig from "./config";

interface Sender {
    on(event: "open", listener: (id: string) => void): this;
    on(event: "disconnected", listener: () => void): this;
    on(event: "connect", listener: (connection: DataConnection) => void): this;
    on(event: "error", listener: (error: string) => void): this;

    on(event: 'progress', listener: (file: File, bytes: number) => void): this;
    on(event: 'complete', listener: (file: File) => void): this;
    on(event: "cancel", listener: () => void): this;
    on(event: "reject", listener: () => void): this;
    on(event: "accept", listener: () => void): this;
}

class Sender extends EventEmitter {
    peer: Peer;
    sender: any;
    connection?: DataConnection;
    public isActive = true;
    constructor(public readonly id: string, private readonly file: File) {
        super();
        const peer = this.peer = new Peer(id, peerConfig);
        peer.on("close", () => {
            this.emitError("peer closed");
        });

        peer.on("error", err => {
            this.emitError(err?.message ?? err);
        })
        
        peer.on("disconnected", () => {
            this.emit("disconnected");
        });

        peer.on("open", id => {
            console.log("peer is open: ", id);
            this.emit("open", id);
        });

        peer.on("connection", (connection) => {
            console.log("new connection", connection.label);
            this.connection = connection;
            connection.on("open", () => {
                this.emit("connect", connection);
                this.openConnection();
            });

            connection.on("close", () => {
                this.emitError("connection closed");
            });
            
            connection.on("error", (err) => {
                console.log("connection error, video has been paused");
                this.sender?.pause();
                this.emitError(err?.message ?? err);
            });
        });
    }

    emitError(err: string) {
        if (!this.isActive) {
            return;
        }
        this.emit("error", err);
    }

    openConnection() {
        const sender = this.sender = peerFile.send(this.connection, this.file);
        sender.on("progress", (progress: number) => {
            this.emit("progress", this.file, progress);
        });
        sender.on("reject", () => {
            this.emit("reject");
        });
        sender.on("complete", () => {
            this.isActive = false;
            this.emit("complete", this.file);
        });
        sender.on("accept", () => {
            this.emit("accept");
        });
        sender.on("cancel", () => {
            this.isActive = false;
            this.emit("cancel");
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
        this.isActive = false;
        this.sender?.cancel();
        return this;
    }

    close() {
        this.connection?.close();
        this.peer.destroy();
        console.log("connection closed");
    }
}

export default Sender;
