import dotenv from "dotenv";
import path from "path";

dotenv.config({
    path: "../.env",
});
export const google = {
    clientId: process.env.GOOGLE_AUTH_CLIENT,
};
export const session = {
    key: "YACSSESSION",
};
export const app = {
    port: process.env.PORT || 3000,
};
export const webPush = {
    publicKey: process.env.WEBPUSH_PUBLIC_KEY,
    privateKey: process.env.WEBPUSH_PRIVATE_KEY,
};

export const paths = {
    public: path.resolve(__dirname, "../../public"),
};
export const database = {
    redis: process.env.REDIS_HOST ?? "localhost",
    mongo: process.env.MONGO_DB ?? "mongodb://127.0.0.1/yacs",
};
