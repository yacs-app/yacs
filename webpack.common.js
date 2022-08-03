const dotenv = require("dotenv");
dotenv.config();
const path = require("path");
const webpack = require("webpack");
const WebpackPwaManifest = require("webpack-pwa-manifest");
const MomentLocalesPlugin = require("moment-locales-webpack-plugin");
const HTMLWebpackPlugin = require("html-webpack-plugin");

const tsLoader = {
    test: /\.tsx?$/,
    use: {
        loader: "babel-loader",
        options: {
            cacheDirectory: true,
            babelrc: false,
            presets: [
                [
                    "@babel/preset-env",
                    { targets: { browsers: "last 2 versions" } }, // or whatever your project requires
                ],
                "@babel/preset-typescript",
                "@babel/preset-react",
            ],
            plugins: [
                // plugin-proposal-decorators is only needed if you're using experimental decorators in TypeScript
                "@babel/plugin-transform-runtime",
                ["@babel/plugin-proposal-decorators", { legacy: true }],
                ["@babel/plugin-proposal-class-properties", { loose: true }],
                "react-hot-loader/babel",
            ],
        },
    },
};

const envs = ["WEBPUSH_PUBLIC_KEY", "GOOGLE_AUTH_CLIENT"].reduce((data, env) => {
    data[`process.env.${env}`] = JSON.stringify(process.env[env]);
    return data;
}, {});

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
            favicon: path.resolve(__dirname, "app/assets/favicon.png"),
        }),
        new WebpackPwaManifest(require("./app/manifest")),
        new MomentLocalesPlugin(),
        new webpack.DefinePlugin(envs),
    ],
};
