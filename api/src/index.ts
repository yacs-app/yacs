import * as config from "./config";
import { server, app, io, servePeer as $peer, closePeerSockets } from "./server";
import socket from "./socket";
import { app as appRoutes } from "./routes";
import User from "./user/User";
import authSocket from "./auth/socket-middleware";
import { rateLimiter } from "./guard/rate-limiter";
import mongoose from "mongoose";
import { database as dbConfig } from "./config";
import { createLogger } from "./libs/logger";
import { $static } from "./static";
import { healthRoutes } from "./health/health-handler";
import { startCallSweeper } from "./call/call-service";
import { cache } from "./libs/cache";
import image from "./middlewares/image";
const logger = createLogger("app/startup");

const SHUTDOWN_TIMEOUT = 10_000;

async function shutdown(signal: NodeJS.Signals) {
  logger.info("Received %s, shutting down", signal);
  setTimeout(() => {
    logger.error("Shutdown timed out, forcing exit");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT).unref();
  closePeerSockets();
  await new Promise<void>((resolve) => io.close(() => resolve()));
  await mongoose.disconnect();
  cache.disconnect();
  logger.info("Shutdown complete");
  process.exit(0);
}

process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);

async function initializeDatabase() {
  const connection = await mongoose.set("strictQuery", true).connect(dbConfig.mongo);
  return connection;
}

logger.info("Connecting to database");
await initializeDatabase();
logger.info("Database connected successfully");
io.use(authSocket());
app.use($static());
app.use(image("/_media/img", config.paths.media));
app.use($peer());
app.use(healthRoutes.routes());
app.use(rateLimiter());
socket();
app.use(appRoutes.routes());
app.use(appRoutes.allowedMethods());
logger.info("Resetting user online status");
await User.resetStatus();
await startCallSweeper();
server.listen(config.app.port, () => {
  logger.info("Server listening on port %s", config.app.port);
});
