import http from "http";
import Koa from "koa";
import Debug from "debug";
import socket from "socket.io";
import apiRouter from "./routes";
import * as config from "./config";
import koaStatic from "koa-static";
const debug = console.log.bind(console);
const app = new Koa();
const server = http.createServer(app.callback());
export const io = socket(server);
const historyApiFallback = require('koa-history-api-fallback');

// Connecting to mongodb
import "./models/connection";
import socketInit from "./socket";
import socketAuth from "./middlewares/socket-auth";

app.use(historyApiFallback());
io.use(socketAuth());
socketInit(io);
app.use(apiRouter.routes());
app.use(apiRouter.allowedMethods());
app.use(koaStatic('public'));
server.listen(config.app.port, () => {
    debug("Server is lisening on %s", config.app.port);
});
