import path from "node:path";
import MiniCssExtractPlugin from "mini-css-extract-plugin";
import { common, __dirname } from "./webpack.common.js";

/**
 * @type {import('webpack').Configuration}
 */
export default {
    ...common,
    cache: common.cache,
    devtool: "source-map",
    entry: "./src/index.ts",
    output: {
        filename: "[name]-[fullhash].js",
        publicPath: "/",
        path: path.resolve(__dirname, "dist"),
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
        new MiniCssExtractPlugin({
            filename: "[name]-[fullhash].css",
            chunkFilename: "[id].css",
        }),
        ...common.plugins,
    ],

    optimization: {
        splitChunks: {
            chunks: "all",
        },
    },
};
