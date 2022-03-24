const isDev = process.env.NODE_ENV === "development";
export const app = {
    name: "YACS",
    url: "https://yacs.live",
};

export const google = {
    clientId: "70305303197-d52h7ku520p521qdamm58n43nv0kilrr.apps.googleusercontent.com",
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
