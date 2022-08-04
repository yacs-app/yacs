import http from "http";
import Koa from "koa";
import { Server as SocketServer } from "socket.io";
import Redis from "ioredis";
import ratelimit from "koa-ratelimit";
import { PeerServer } from "peer";
import { database } from "./config";
import mongoose from "mongoose";

mongoose.connect(database.mongo);
export const app = new Koa();
app.proxy = true;

// app.use(
//     ratelimit({
//         driver: "redis",
//         db: new Redis({ host: database.redis }),
//         duration: 60000,
//         errorMessage: "Sometimes you just have to slow down.",
//         id: (ctx) => ctx.ip,
//         headers: {
//             remaining: "Rate-Limit-Remaining",
//             reset: "Rate-Limit-Reset",
//             total: "Rate-Limit-Total",
//         },
//         max: 100,
//         disableHeader: false,
//     })
// );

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
