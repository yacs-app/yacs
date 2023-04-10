import http from "http";
import Koa from "koa";
import { Server as SocketServer } from "socket.io";
import { PeerServer } from "peer";
import { database } from "./config";
import mongoose from "mongoose";
import User from "./modules/user/User";
import Debug from "debug";
const debug = Debug("app:server");
mongoose
    .set("strictQuery", true)
    .connect(database.mongo)
    .then(async () => {
        await User.resetStatus();
        debug("Reset user online status");
    })
    .catch((err) => {
        console.log("unable to connect to mongodb", err.message);
    });
export const app = new Koa();
app.proxy = true;
export const server = http.createServer(app.callback());
export const io = new SocketServer(server, { serveClient: false });
const peerServer = PeerServer({
    port: 4337,
    path: "/app",
    proxied: true,
});
peerServer.on("connection", (client) => {
    console.log("Connected client", client.getId());
});
