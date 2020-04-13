import http from "http";
import Koa from "koa";
import socket from "socket.io";

export const app = new Koa();
export const server = http.createServer(app.callback());
export const io = socket(server);
