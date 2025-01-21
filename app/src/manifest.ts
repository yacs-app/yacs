import type { ManifestOptions } from "vite-plugin-pwa";

export const manifest: Partial<ManifestOptions> = {
  short_name: "YACS",
  name: "Yet another chatting software",
  description: "Chat with anyone without sharing any personal details",
  categories: ["Communications"],
  icons: [
    {
      src: "/logo-128.png",
      sizes: "128x128",
      type: "image/png",
    },
    {
      src: "/logo-256.png",
      sizes: "256x256",
      type: "image/png",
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
    },
  ],
  start_url: "/",
  background_color: "#dfdfdf",
  display: "standalone",
  scope: "/",
  theme_color: "#34495E",
  share_target: {
    action: "/share",
    method: "GET",
    params: {
      title: "title",
      text: "text",
      url: "url",
    },
  },
};
