import path from "path";

export const root = path.resolve(process.cwd(), "..");

export const google = {
  clientId: process.env.GOOGLE_AUTH_CLIENT,
};

export const session = {
  key: "YACSSESSION",
} as const;

export const app = {
  port: process.env.PORT || 3000,
  privateKey: process.env.PRIVATE_KEY!,
};

export const webPush = {
  publicKey: process.env.WEBPUSH_PUBLIC_KEY,
  privateKey: process.env.WEBPUSH_PRIVATE_KEY,
};

export const paths = {
  public: path.resolve(root, "public"),
  media: path.resolve(root, process.env.MEDIA_PATH ?? "media"),
  client: path.resolve(root, process.env.CLIENT_PATH ?? "app/dist"),
};

export const database = {
  redis: process.env.REDIS_HOST ?? "redis://localhost",
  mongo: process.env.MONGO_DB ?? "mongodb://127.0.0.1/yacs",
};
