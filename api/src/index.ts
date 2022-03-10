// Connecting to mongodb
import * as config from "./config";
import koaStatic from "koa-static";
import Debug from "debug";
import historyApiFallback from "koa-history-api-fallback";
import { server, app, io } from "./server";
import socket from "./socket";
import apiRouter from "./routes";
import "./models/connection";
import authSocket from "./middlewares/socket-auth";
import path from "path";

const debug = Debug("app:server");
io.use(authSocket());
socket();

app.use(apiRouter.routes());
app.use(apiRouter.allowedMethods());
app.use(historyApiFallback());
app.use(koaStatic(path.resolve("../public"), { hidden: true }));

server.listen(config.app.port, () => {
    debug("Server is listening on %s", config.app.port);
});
