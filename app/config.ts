const isDev = process.env.NODE_ENV === "development";
export const app = {
    name: "YACS",
    url: "https://yacs.live"
};

export const peerConfig = isDev ? {
    host: "localhost",
    port: 4337,
    path: "/app",
} : {
    host: location.host,
    port: 443,
    path: "/app",
};
