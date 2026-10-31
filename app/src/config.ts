export const isProduction = import.meta.env.PROD;

export const app = {
  name: "YACS",
  url: "https://yacs.in",
};

export const serviceWorkerEnabled = isProduction;

export const peerConfig = {
  host: location.hostname,
  port: Number(location.port) || (location.protocol === "https:" ? 443 : 80),
  secure: location.protocol === "https:",
  path: "/app",
};
