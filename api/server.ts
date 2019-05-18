import http from "http";
import Koa from "koa";
import Debug from "debug";
import socket from "socket.io";
import apiRouter from "./routes";
const debug = console.log.bind(console);
const app = new Koa();
const server = http.createServer(app.callback());
export const io = socket(server);
// Connecting to mongodb
import "./models/connection";
import socketInit from "./socket";
import socketAuth from "./middlewares/socket-auth";

io.use(socketAuth());
socketInit(io);
app.use(apiRouter.routes());
app.use(apiRouter.allowedMethods());

server.listen(3000, () => {
    debug("Server is lisening on %s", 3000);
});
