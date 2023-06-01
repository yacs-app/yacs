const common = require("./webpack.common");
const path = require("path");
const ForkTsCheckerWebpackPlugin = require("fork-ts-checker-webpack-plugin");
const ip = require("ip").address();

module.exports = {
    ...common,
    entry: ["react-hot-loader/patch", "./src/index.ts"],
    cache: common.cache,
    output: {
        publicPath: "/",
    },
    ignoreWarnings: [{ module: /peerjs/ }],
    target: "web",
    mode: "development",
    module: {
        rules: [
            ...common.module.rules,
            { test: /\.scss$/, use: ["style-loader", "css-loader", "sass-loader"] },
            { test: /\.css$/, use: ["style-loader", "css-loader"] },
        ],
    },
    plugins: [new ForkTsCheckerWebpackPlugin(), ...common.plugins],
    devServer: {
        port: 9000,
        host: "0.0.0.0",
        hot: true,
        static: {
            directory: path.join(__dirname, "../public"),
        },
        historyApiFallback: true,
        proxy: {
            "/api": {
                target: `http://${ip}:3000`,
            },
            "/socket.io": {
                target: `http://${ip}:3000`,
                ws: true,
            },
        },
    },
};
