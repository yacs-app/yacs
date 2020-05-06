import Peer, { DataConnection } from "peerjs";
import { EventEmitter } from "events";
import * as peerFile from "peer-file";

const readFileAsBuffer = (blob: Blob) => {
    const reader = new FileReader();
    const promise = new Promise<ArrayBuffer>((resolve, reject) => {
        reader.onload = () => {
            if(reader.error) {
                reject(reader.error);
            } else {
                resolve(reader.result as ArrayBuffer);
            }
        }
    });
    reader.readAsArrayBuffer(blob);
    return promise;
}

function sliceandsend(file: File, con: DataConnection) {
    var fileSize = file.size;
    var name = file.name;
    var mime = file.type;
    var chunkSize = 64 * 1024; // bytes
    var offset = 0;

 function readchunk() {
    var r = new FileReader();
    var blob = file.slice(offset, chunkSize + offset);
    r.onload = function(evt) {
        if (!r.error) {
            offset += chunkSize;
            console.log("sending: " + (offset / fileSize) * 100 + "%");
            if (offset >= fileSize) {
                con.send(r.result); ///final chunk
                console.log("Done reading file " + name + " " + mime);
                return;
            }
            else {                    
                con.send(r.result);
            }               
        } else {
            console.log("Read error: " + r.error);
            return; 
        }
        readchunk();
       };
        r.readAsArrayBuffer(blob);
    }
    readchunk();
}

class FileShare {
    p?: Peer;
    constructor(public readonly id: string) {
    }

    async peer(id?: string) {
        const peer = new Peer(id, {
            host: "localhost",
            port: 4000,
            path: "/app"
        });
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
