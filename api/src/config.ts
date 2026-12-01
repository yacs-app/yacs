import path from "path";
import { pathToFileURL } from "url";
import { env } from "./libs/env";

export const root = path.resolve(process.cwd(), "..");
export const rootUrl = pathToFileURL(root + path.sep);

function mediaPath(url: URL) {
  if (url.protocol !== "file:") {
    throw new Error(`MEDIA_URL scheme "${url.protocol}" is not supported, use file://`);
  }
  return url;
}

export const google = {
  clientId: env.optional("GOOGLE_AUTH_CLIENT"),
};

export const session = {
  key: "YACSSESSION",
  secure: env.bool("COOKIE_SECURE", false),
  days: env.int("SESSION_DAYS", 30),
};

export const app = {
  port: env.int("PORT", 3000),
  key: env("APP_KEY"),
  // Public URL of the app (e.g. https://chat.example.com). Enables declarative Web Push.
  url: env.optional("APP_URL"),
  trustProxy: env.bool("TRUST_PROXY", true),
};

export const push = {
  subject: env("VAPID_SUBJECT", app.url ?? "mailto:admin@localhost"),
};

export const rateLimit = {
  enabled: env.bool("RATE_LIMIT_ENABLED", true),
  max: env.int("RATE_LIMIT_MAX", 100),
  windowSeconds: env.int("RATE_LIMIT_WINDOW_SECONDS", 60),
};

export const uploads = {
  maxImageKb: env.int("MAX_IMAGE_KB", 10 * 1024),
};

export const retention = {
  guestDays: env.int("GUEST_RETENTION_DAYS", 30),
};

export const discover = {
  // Discovery switches off this many days after the location was last refreshed.
  ttlDays: env.number("DISCOVER_TTL_DAYS", 14),
};

export const paths = {
  public: path.resolve(root, "public"),
  media: mediaPath(env.url("MEDIA_URL", "file://./public/media", rootUrl)),
};

export const turn = {
  urls: env.strings("TURN_URLS"),
  secret: env.optional("TURN_SECRET"),
  ttl: env.int("TURN_TTL_SECONDS", 24 * 60 * 60),
};

export const database = {
  redis: env("CACHE_URL", "redis://localhost"),
  mongo: env("DB_URL", "mongodb://127.0.0.1/yacs"),
};
