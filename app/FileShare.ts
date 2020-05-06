import Peer, { DataConnection } from "peerjs";
import { EventEmitter } from "events";
import * as peerFile from "peer-file";
const isDev = process.env.NODE_ENV === "development";

const peerConfig = isDev ? {
    host: "localhost",
    port: 4337,
    path: "/app"
} : {
    host: "yacs.ga",
    port: 443,
    path: "/app"
}

class FileShare {
    p?: Peer;
    constructor(public readonly id: string) {
    }

    async peer(id?: string) {
        const peer = new Peer(id, peerConfig);
        peer.on('disconnected', function () {
            peer.reconnect();
        });
        await new Promise((resolve, reject) => {
            peer.on("open", resolve);
            peer.on("error", reject);
        });
        return peer;
    }

    async send(file: File) {
        const peer = await this.peer();
        this.p = peer;
        const connection = peer.connect(this.id, {
            reliable: true
        });
        return new Promise<EventEmitter>((r, reject) => {
            connection.on("open", () => {
              r(peerFile.send(connection, file));  
            });
            connection.on("error", reject);
        });
    }

    async receive() {
        const peer = await this.peer(this.id);
        this.p = peer;
        return new Promise<EventEmitter>((r, reject) => {
            peer.on("connection", connection => {
                connection.on("open", () => {
                    r(peerFile.receive(connection))
                });
                connection.on("error", err => {
                    reject(err);
                })
            });
        });
    }

    close() {
        if (!this.p) {
            return;
        }
        this.p.destroy();
    }
}

export default FileShare;
