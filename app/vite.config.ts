import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";
import { nodePolyfills } from "vite-plugin-node-polyfills";
import svg from "vite-plugin-svgr";
import svgo from "@svgr/plugin-svgo";
import svgJSX from "@svgr/plugin-jsx";
import { VitePWA } from "vite-plugin-pwa";
import { manifest } from "./src/manifest";

const server = "http://localhost:3000";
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
        Buffer: false,
        process: false,
        global: false,
      },
    }),
    VitePWA({
      injectRegister: false,
      manifest,
      devOptions: {
        enabled: true,
      },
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
