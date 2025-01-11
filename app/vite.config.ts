import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";
import { nodePolyfills } from "vite-plugin-node-polyfills";

const server = "http://localhost:3000";

export default defineConfig({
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
  plugins: [react(), nodePolyfills()],
});
