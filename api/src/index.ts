import * as config from "./config";
import Debug from "debug";
import { server, app, io } from "./server";
import socket from "./socket";
import { app as appRoutes } from "./routes";
import User from "./user/User";
import authSocket from "./auth/socket.middleware";
import { rateLimiter } from "./guard/rate-limiter";
import mongoose from "mongoose";
import { database as dbConfig } from "./config";
const debug = Debug("app:server");

async function initializeDatabase() {
    const connection = await mongoose.set("strictQuery", true).connect(dbConfig.mongo);
    return connection;
}

async function bootstrap() {
    await initializeDatabase();
    io.use(authSocket());
    app.use(rateLimiter());
    socket();
    app.use(appRoutes.routes());
    app.use(appRoutes.allowedMethods());
    debug("Reset user online status");
    await User.resetStatus();
    server.listen(config.app.port, () => {
        debug("Server is listening on %s", config.app.port);
    });
}

bootstrap();
