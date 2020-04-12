import * as dotenv from "dotenv";
dotenv.config();

import http from "http";
import Koa from "koa";
import Debug from "debug";
import socket from "socket.io";
import apiRouter from "./routes";
import * as config from "./config";
import koaStatic from "koa-static";
const debug = Debug("app:server");

interface ICustomAppContext {
    mySlowToInitializeClient: string;
  }
  
  interface ICustomAppState {
    poop: string;
  }
  


const app = new Koa<ICustomAppState, ICustomAppContext>();
const server = http.createServer(app.callback());
export const io = socket(server);
import historyApiFallback from "koa-history-api-fallback";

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
    debug("Server is listening on %s", config.app.port);
});
