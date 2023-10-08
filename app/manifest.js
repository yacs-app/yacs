import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
export const __dirname = dirname(fileURLToPath(import.meta.url));
const icon = resolve(__dirname, "./assets");

export default {
    short_name: "YACS",
    name: "Yet another chatting software",
    description: "Chat with anyone without sharing any personal details",
    categories: ["Communications"],
    icons: [
        {
            src: `${icon}/logo-128.png`,
            sizes: "128x128",
            type: "image/png",
        },
        {
            src: `${icon}/logo-256.png`,
            sizes: "256x256",
            type: "image/png",
        },
        {
            src: `${icon}/logo-256-maskable.png`,
            sizes: "256x256",
            type: "image/png",
            purpose: "maskable",
        },
        {
            src: `${icon}/logo-512.png`,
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
