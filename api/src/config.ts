import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

export const root = path.resolve(process.cwd(), "..");

function mediaPath(url = pathToFileURL(path.resolve(root, "media")).href) {
  const parsed = new URL(url);
  if (parsed.protocol !== "file:") {
    throw new Error(`MEDIA_URL scheme "${parsed.protocol}" is not supported, use file://`);
  }
  return fileURLToPath(parsed);
}

export const google = {
  clientId: process.env.GOOGLE_AUTH_CLIENT,
};

export const session = {
  key: "YACSSESSION",
} as const;

if (!process.env.APP_KEY) {
  throw new Error("APP_KEY environment variable is required");
}

export const app = {
  port: process.env.PORT || 3000,
  key: process.env.APP_KEY,
};

export const paths = {
  public: path.resolve(root, "public"),
  media: mediaPath(process.env.MEDIA_URL),
  client: path.resolve(root, process.env.CLIENT_PATH ?? "app/dist"),
};

export const database = {
  redis: process.env.CACHE_URL ?? "redis://localhost",
  mongo: process.env.DB_URL ?? "mongodb://127.0.0.1/yacs",
};
