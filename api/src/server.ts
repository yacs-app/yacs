import http from "http";
import Koa, { type Middleware } from "koa";
import { Server as SocketServer } from "socket.io";
import express from "express";
import { ExpressPeerServer } from "peer";
import { WebSocketServer } from "ws";
import { createLogger } from "./libs/logger";
import { app as config } from "./config";

const logger = createLogger("server/peer");

const PEER_PATH = "/app";

export const app = new Koa();
app.proxy = config.trustProxy;
export const server = http.createServer(app.callback());
export const io = new SocketServer(server, { serveClient: false });

let peerSockets: WebSocketServer | undefined;
const peer = ExpressPeerServer(server, {
  path: PEER_PATH,
  proxied: true,
  createWebSocketServer(options) {
    peerSockets = new WebSocketServer({ noServer: true, path: options.path });
    return peerSockets;
  },
});
const peerHost = express().use(peer);
peer.on("connection", (client) => {
  logger.info("Connected peer client %s", client.getId());
});

server.on("upgrade", (req, socket, head) => {
  const wss = peerSockets;
  if (!wss?.shouldHandle(req)) {
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req));
});

export function servePeer(): Middleware {
  return async (ctx, next) => {
    if (!ctx.path.startsWith(`${PEER_PATH}/`)) {
      return next();
    }
    ctx.respond = false;
    ctx.res.statusCode = 200;
    peerHost(ctx.req, ctx.res);
  };
}

export function closePeerSockets() {
  for (const client of peerSockets?.clients ?? []) {
    client.terminate();
  }
  peerSockets?.close();
}
