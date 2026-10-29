import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";
import svg from "vite-plugin-svgr";
import svgo from "@svgr/plugin-svgo";
import svgJSX from "@svgr/plugin-jsx";
import { VitePWA } from "vite-plugin-pwa";
import { manifest } from "./src/manifest.ts";
import { checker } from "vite-plugin-checker";
import tailwindcss from "@tailwindcss/vite";

const server = "http://localhost:3000";

export default defineConfig({
  build: {
    target: "es2022",
    assetsDir: "_static",
    // Enable minification and compression
    minify: "terser",
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
        pure_funcs: ["console.info", "console.debug", "console.warn"],
      },
      mangle: {
        safari10: true,
      },
    },
    // Enable CSS code splitting for better caching
    cssCodeSplit: true,
    // Enable source maps for production debugging
    sourcemap: false,
    // Optimize chunk size
    chunkSizeWarningLimit: 1000,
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
      "/app/peerjs": {
        target: server,
        ws: true,
      },
      "/_media": {
        target: server,
      },
    },
  },
  resolve: {
    alias: {
      src: resolve(import.meta.dirname, "src"),
    },
  },
  plugins: [
    tailwindcss(),
    react(),
    VitePWA({
      strategies: "injectManifest",
      srcDir: ".",
      filename: "sw.ts",
      injectRegister: false,
      manifest,
      injectManifest: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,webp,woff2}"],
      },
      devOptions: {
        enabled: false,
      },
    }),
    svg({
      svgrOptions: {
        plugins: [svgo, svgJSX],
      },
    }),
    checker({ typescript: true }),
  ],
});
