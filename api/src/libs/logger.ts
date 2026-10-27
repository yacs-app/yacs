import pino from "pino";
import { env } from "./env";

const isDevelopment = env.optional("NODE_ENV") === "development";

const pinoLogger = pino({
  level: env("LOG_LEVEL", "info"),
  transport: env.bool("LOG_PRETTY", isDevelopment)
    ? {
        target: "pino-pretty",
        options: {
          colorize: true,
          translateTime: "SYS:standard",
          ignore: "pid,hostname",
        },
      }
    : undefined,
});

export function createLogger(namespace: string) {
  return pinoLogger.child({ module: namespace });
}
