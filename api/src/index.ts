import * as config from "./config.js";
import Debug from "debug";
import { server, app, io } from "./server";
import socket from "./socket";
import apiRouter from "./routes";
import authSocket from "./modules/auth/socket.middleware";
import { rateLimiter } from "./middlewares/rate-limiter";

const debug = Debug("app:server");
io.use(authSocket());
app.use(rateLimiter());
socket();
app.use(apiRouter.routes());
app.use(apiRouter.allowedMethods());

server.listen(config.app.port, () => {
    debug("Server is listening on %s", config.app.port);
});
