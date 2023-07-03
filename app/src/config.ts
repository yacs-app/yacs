const isDev = process.env.NODE_ENV === "development";
export const app = {
    name: "YACS",
    url: "https://yacs.live",
};

export const publicKey = process.env.WEBPUSH_PUBLIC_KEY;

export const serviceWorkerEnabled = process.env.SERVICE_WORKER === "true";

export const google = {
    clientId: process.env.GOOGLE_AUTH_CLIENT!,
} as const;

export const peerConfig = isDev
    ? {
          host: "localhost",
          port: 4337,
          path: "/app",
      }
    : {
          host: location.host,
          port: 443,
          path: "/app",
      };
