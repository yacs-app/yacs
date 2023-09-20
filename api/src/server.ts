import http from "http";
import Koa from "koa";
import { Server as SocketServer } from "socket.io";
import { PeerServer } from "peer";

export const app = new Koa();
app.proxy = true;
export const server = http.createServer(app.callback());
export const io = new SocketServer(server, { serveClient: false });
let peer: any;
const peerServer = PeerServer(
    {
        port: 4337,
        path: "/app",
        proxied: true,
    },
    (_server) => (peer = _server)
);
peerServer.on("connection", (client) => {
    console.log("Connected client", client.getId());
});

process.on("SIGTERM", () => {
    console.log("Closing servers");
    peer.close();
    server.close();
});
