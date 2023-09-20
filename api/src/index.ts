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
    debug("Reset user online status");
    await User.resetStatus();
    return connection;
}

async function bootstrap() {
    await initializeDatabase();
    io.use(authSocket());
    app.use(rateLimiter());
    socket();
    app.use(appRoutes.routes());
    app.use(appRoutes.allowedMethods());
    server.listen(config.app.port, () => {
        console.log("Server is listening on %s", config.app.port);
    });
}

bootstrap();
