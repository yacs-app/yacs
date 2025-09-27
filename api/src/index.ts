import * as config from "./config";
import { server, app, io } from "./server";
import socket from "./socket";
import { app as appRoutes } from "./routes";
import User from "./user/User";
import authSocket from "./auth/socket-middleware";
import { rateLimiter } from "./guard/rate-limiter";
import mongoose from "mongoose";
import { database as dbConfig } from "./config";
import { createLogger } from "./libs/logger";
const logger = createLogger("app/startup");

async function initializeDatabase() {
  const connection = await mongoose.set("strictQuery", true).connect(dbConfig.mongo);
  return connection;
}

logger.info("Connecting to database");
await initializeDatabase();
logger.info("Database connected successfully");
io.use(authSocket());
app.use(rateLimiter());
socket();
app.use(appRoutes.routes());
app.use(appRoutes.allowedMethods());
logger.info("Resetting user online status");
await User.resetStatus();
server.listen(config.app.port, () => {
  logger.info("Server listening on port %s", config.app.port);
});
