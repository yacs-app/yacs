const dotenv = require("dotenv");
dotenv.config({
    path: "../.env",
});
const path = require("path");
const webpack = require("webpack");
const WebpackPwaManifest = require("webpack-pwa-manifest");
const MomentLocalesPlugin = require("moment-locales-webpack-plugin");
const HTMLWebpackPlugin = require("html-webpack-plugin");

const envExpose = ["WEBPUSH_PUBLIC_KEY", "GOOGLE_AUTH_CLIENT"];

const tsLoader = {
    test: /\.tsx?$/,
    use: {
        loader: "babel-loader",
        options: {
            cacheDirectory: true,
        },
    },
};

const envs = envExpose.reduce((data, env) => {
    data[`process.env.${env}`] = JSON.stringify(process.env[env]);
    return data;
}, {});

console.table(envs);

module.exports = {
    module: {
        rules: [
            tsLoader,
            { test: /\.(mp3|wav)$/, loader: "file-loader" },
            { test: /\.png$/, loader: "file-loader" },
            { test: /\.jpe?g$/, loader: "file-loader" },
            { test: /\.webp$/, loader: "file-loader" },
            { test: /\.svg$/, loader: "react-svg-loader" },
        ],
    },
    plugins: [
        new HTMLWebpackPlugin({
            template: path.resolve(__dirname, "templates/index.html"),
            favicon: path.resolve(__dirname, "assets/favicon.png"),
        }),
        new WebpackPwaManifest(require("./manifest")),
        new MomentLocalesPlugin(),
        new webpack.ProvidePlugin({
            Buffer: ["buffer", "Buffer"],
        }),
        new webpack.DefinePlugin(envs),
    ],
};
