import http from "http";
import Koa from "koa";
import { Server as SocketServer } from "socket.io";
import { PeerServer } from "peer";
import { database } from "./config";
import mongoose from "mongoose";
mongoose.connect(database.mongo);
export const app = new Koa();
app.proxy = true;
export const server = http.createServer(app.callback());
export const io = new SocketServer(server);
const peerServer = PeerServer({
    port: 4337,
    path: "/app",
    proxied: true,
});
peerServer.on("connection", (client) => {
    console.log("Connected client", client.getId());
});
