import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";
import { nodePolyfills } from "vite-plugin-node-polyfills";
import svg from "vite-plugin-svgr";
import svgo from "@svgr/plugin-svgo";
import svgJSX from "@svgr/plugin-jsx";
import { VitePWA } from "vite-plugin-pwa";
import { manifest } from "./src/manifest";
import { checker } from "vite-plugin-checker";
import tailwindcss from "@tailwindcss/vite";

const server = "http://localhost:3000";

export default defineConfig({
  build: {
    target: "es2022",
    assetsDir: "_static",
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            // Vendor chunk for large libraries
            { name: "vendor", test: /node_modules[\\/](react|react-dom|@reduxjs[\\/]toolkit|redux)[\\/]/ },
            // UI chunk for MUI components
            { name: "ui", test: /node_modules[\\/](@mui[\\/](material|styles)|@emotion[\\/](react|styled))[\\/]/ },
            // Socket.io and real-time features
            { name: "realtime", test: /node_modules[\\/](socket\.io-client|peerjs)[\\/]/ },
            // Media and file handling
            { name: "media", test: /node_modules[\\/](cropperjs|react-cropper|protobufjs)[\\/]/ },
            // Utilities
            { name: "utils", test: /node_modules[\\/](lodash-es|date-fns|axios|classnames)[\\/]/ },
          ],
        },
      },
    },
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
      "/media": {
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
      injectManifest: {
        swSrc: "./service-worker.ts",
      },
      // PWA optimization settings
      workbox: {
        // Cache all static assets
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        // Maximum cache size (50MB)
        maximumFileSizeToCacheInBytes: 50 * 1024 * 1024,
        // Runtime caching for API calls
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/api\./,
            handler: "NetworkFirst",
            options: {
              cacheName: "api-cache",
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 5 * 60, // 5 minutes
              },
            },
          },
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp)$/,
            handler: "CacheFirst",
            options: {
              cacheName: "images-cache",
              expiration: {
                maxEntries: 200,
                maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
              },
            },
          },
        ],
      },
      // Development settings
      devOptions: {
        enabled: false, // Disable in development for faster builds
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
