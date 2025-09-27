import http from "http";
import Koa from "koa";
import { Server as SocketServer } from "socket.io";
import { PeerServer } from "peer";
import { createLogger } from "./libs/logger";

const logger = createLogger("server/peer");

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
  logger.info("Connected peer client %s", client.getId());
});
