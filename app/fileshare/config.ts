const isDev = process.env.NODE_ENV == "development";

const peerConfig = isDev ? {
    host: "localhost",
    port: 4337,
    path: "/app",
} : {
    host: "yacs.ga",
    port: 443,
    path: "/app",
}

export default peerConfig;
