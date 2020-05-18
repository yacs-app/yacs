import path from "path";

export const session = {
    key: "YACSSESSION"
};
export const app = {
    "port": process.env.PORT || 3000,
}
export const webPush = {
    publicKey: process.env.WEBPUSH_PUBLIC_KEY,
    privateKey: process.env.WEBPUSH_PRIVATE_KEY
}

export const paths = {
    public: path.resolve(__dirname, '../public')
}
