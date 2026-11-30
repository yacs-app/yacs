import type { ManifestOptions } from "vite-plugin-pwa";

export const manifest: Partial<ManifestOptions> = {
  // Stable identity for the installed app, independent of start_url.
  id: "/",
  short_name: "YACS",
  name: "Yet another chatting software",
  description: "Chat with anyone without sharing any personal details",
  categories: ["communications", "social"],
  orientation: "portrait-primary",
  dir: "ltr",
  lang: "en-US",
  icons: [
    {
      src: "/logo-128.png",
      sizes: "128x128",
      type: "image/png",
      purpose: "any",
    },
    {
      src: "/logo-256.png",
      sizes: "256x256",
      type: "image/png",
      purpose: "any",
    },
    {
      src: "/logo-256-maskable.png",
      sizes: "256x256",
      type: "image/png",
      purpose: "maskable",
    },
    {
      src: "/logo-512.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "any",
    },
  ],
  start_url: "/",
  background_color: "#dfdfdf",
  display: "standalone",
  display_override: ["window-controls-overlay", "standalone", "minimal-ui"],
  scope: "/",
  // Links opened into the installed app (e.g. a scanned QR code on Android)
  // reuse its open window instead of starting another one.
  launch_handler: { client_mode: "navigate-existing" },
  // Desktop Chrome: open in-scope links in the installed app (Android does this already).
  handle_links: "preferred",
  theme_color: "#34495E",
  shortcuts: [
    {
      name: "New Chat",
      short_name: "New Chat",
      description: "Start a new conversation",
      url: "/new",
      icons: [{ src: "/logo-128.png", sizes: "128x128" }],
    },
    {
      name: "Settings",
      short_name: "Settings",
      description: "Open app settings",
      url: "/settings",
      icons: [{ src: "/logo-128.png", sizes: "128x128" }],
    },
  ],
  // POST so images can be shared in too; the service worker receives it (see sw.ts).
  share_target: {
    action: "/share",
    method: "POST",
    enctype: "multipart/form-data",
    params: {
      title: "title",
      text: "text",
      url: "url",
      files: [{ name: "files", accept: ["image/*"] }],
    },
  },
  // Protocol handlers for better integration
  protocol_handlers: [
    {
      protocol: "web+yacs",
      url: "/connect?url=%s",
    },
  ],
  // Edge-side includes for faster loading
  prefer_related_applications: false,
};
