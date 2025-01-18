import path from "node:path";
import { common, __dirname } from "./webpack.common.js";
import ForkTsCheckerWebpackPlugin from "fork-ts-checker-webpack-plugin";
import ReactRefresh from "@pmmmwh/react-refresh-webpack-plugin";
import CircularDependencyPlugin from "circular-dependency-plugin";
import ipAddress from "ip";
const ip = ipAddress.address();
/**
 * @type {import('webpack-dev-server').Configuration}
 */
const devServer = {
  port: 9000,
  host: "0.0.0.0",
  hot: true,
  static: {
    directory: path.join(__dirname, "../public"),
  },
  historyApiFallback: true,
  proxy: [
    { context: ["/api"], target: `http://${ip}:3000` },
    { context: ["/socket.io"], target: `http://${ip}:3000`, ws: true },
  ],
};

/**
 * @type {import('webpack').Configuration}
 */
export default {
  ...common,
  entry: ["./src/index.ts"],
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
  plugins: [
    new ForkTsCheckerWebpackPlugin(),
    ...common.plugins,
    new ReactRefresh(),
    new CircularDependencyPlugin({
      exclude: /node_modules/,
    }),
  ],
  devServer,
};
