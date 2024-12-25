import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import webpack from "webpack";
import WebpackPwaManifest from "webpack-pwa-manifest";
import MomentLocalesPlugin from "moment-locales-webpack-plugin";
import HTMLWebpackPlugin from "html-webpack-plugin";
import workbox from "workbox-webpack-plugin";
import NodePolyfillPlugin from "node-polyfill-webpack-plugin";

export const __dirname = path.dirname(fileURLToPath(import.meta.url));

import manifest from "./manifest.js";

dotenv.config({
    path: path.resolve(__dirname, "../.env"),
});
const envExpose = ["WEBPUSH_PUBLIC_KEY", "GOOGLE_AUTH_CLIENT", "SERVICE_WORKER"];

const tsLoader = {
    test: /\.tsx?$/,
    use: {
        loader: "babel-loader",
        options: {
            cacheDirectory: path.resolve(__dirname, "../node_modules/.cache/app/babel"),
        },
    },
};

const envs = envExpose.reduce((data, env) => {
    data[`process.env.${env}`] = JSON.stringify(process.env[env]);
    return data;
}, {});

const isServiceWorkerEnabled = process.env.SERVICE_WORKER === "true";

console.table(envs);

/**
 * @type {import('webpack').Configuration}
 */
export const common = {
    cache: {
        type: "filesystem",
        allowCollectingMemory: true,
        cacheDirectory: path.resolve(__dirname, "../node_modules/.cache/app/webpack"),
    },
    devtool: "eval-cheap-source-map",
    module: {
        rules: [
            tsLoader,
            { test: /\.(mp3|wav|png|jpe?g|webp)$/, loader: "file-loader" },
            { test: /\.svg$/, loader: "@svgr/webpack" },
        ],
    },
    resolve: {
        alias: {
            querystring: "qs",
            src: path.resolve(__dirname, "src/"),
            components: path.resolve(__dirname, "components/"),
            libs: path.resolve(__dirname, "libs/"),
        },
        extensions: [".ts", ".tsx", ".js"],
    },
    plugins: [
        new webpack.ProvidePlugin({
            Buffer: ["buffer", "Buffer"],
        }),
        new HTMLWebpackPlugin({
            template: path.resolve(__dirname, "templates/index.html"),
            favicon: path.resolve(__dirname, "assets/favicon.png"),
        }),
        new MomentLocalesPlugin(),
        new NodePolyfillPlugin(),
        new webpack.DefinePlugin(envs),
        isServiceWorkerEnabled &&
            new workbox.InjectManifest({
                swSrc: path.resolve(__dirname, "service-worker.ts"),
            }),
        isServiceWorkerEnabled && new WebpackPwaManifest(manifest),
    ].filter(Boolean),
};
