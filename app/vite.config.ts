import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";
import { nodePolyfills } from "vite-plugin-node-polyfills";
import svg from "vite-plugin-svgr";
import svgo from "@svgr/plugin-svgo";
import svgJSX from "@svgr/plugin-jsx";
const server = "http://localhost:3000";
import { VitePWA } from "vite-plugin-pwa";

const isDev = process.env.NODE_ENV === "development";

export default defineConfig({
  build: {
    target: "es2022",
  },
  publicDir: resolve("../public"),
  server: {
    proxy: {
      "/api": {
        target: server,
      },
      "/socket.io": {
        target: server,
        ws: true,
      },
    },
  },
  resolve: {
    alias: {
      src: resolve(import.meta.dirname, "src"),
    },
  },
  plugins: [
    react(),
    nodePolyfills({
      globals: {
        process: false,
        Buffer: false,
        global: false,
      },
    }),
    VitePWA({
      injectRegister: false,
      injectManifest: {
        swSrc: "./service-worker.ts",
      },
    }),
    svg({
      svgrOptions: {
        plugins: [svgo, svgJSX],
      },
    }),
  ],
});
