const MiniCssExtractPlugin = require("mini-css-extract-plugin");
const workbox = require("workbox-webpack-plugin");
const common = require("./webpack.common");

const path = require("path");
module.exports = {
    entry: "./src/main.tsx",
    output: {
        filename: "[name]-[fullhash].js",
        publicPath: "/",
        path: path.resolve(__dirname, "../public"),
    },
    target: "web",
    mode: "production",
    module: {
        rules: [
            ...common.module.rules,
            { test: /\.scss$/, use: [MiniCssExtractPlugin.loader, "css-loader", "sass-loader"] },
            { test: /\.css$/, use: ["style-loader", "css-loader"] },
        ],
    },
    plugins: [
        new workbox.InjectManifest({
            swSrc: path.resolve(__dirname, "service-worker.js"),
        }),
        new MiniCssExtractPlugin({
            filename: "[name]-[fullhash].css",
            chunkFilename: "[id].css",
        }),
        ...common.plugins,
    ],
    resolve: {
        alias: {
            querystring: "qs",
        },
        extensions: [".ts", ".tsx", ".js"],
    },
    optimization: {
        splitChunks: {
            chunks: "all",
        },
    },
};
