export const isProduction = import.meta.env.PROD;
const isDev = !isProduction;

export const app = {
  name: "YACS",
  url: "https://yacs.in",
};

export const publicKey = import.meta.env.VITE_WEBPUSH_PUBLIC_KEY;

export const serviceWorkerEnabled = import.meta.env.VITE_SERVICE_WORKER === "true";

export const google = {
  clientId: import.meta.env.VITE_GOOGLE_AUTH_CLIENT!,
} as const;

// console.table({ publicKey, serviceWorkerEnabled, ...google });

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
