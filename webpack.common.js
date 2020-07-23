const dotenv = require("dotenv");
dotenv.config();
const path = require('path');
const webpack = require("webpack");
const workbox = require('workbox-webpack-plugin');
const WebpackPwaManifest = require('webpack-pwa-manifest');
const MomentLocalesPlugin = require('moment-locales-webpack-plugin');

const envs = ["WEBPUSH_PUBLIC_KEY"].reduce((data, env) => {
	data[env] = JSON.stringify(process.env[env])
	return data;
}, {});

module.exports = {
	module: {
		rules: [
			{ test: /\.(mp3|wav)$/, loader: "file-loader" },
			{ test: /\.png$/, loader: "file-loader" },
			{ test: /\.jpe?g$/, loader: "file-loader" },
			{ test: /\.webp$/, loader: "file-loader" },
			{ test: /\.svg$/, loader: "react-svg-loader" }
		]
	},
	plugins: [
		new workbox.InjectManifest({
			swSrc: path.resolve(__dirname, 'app/service-worker.js'),
		}),
		new WebpackPwaManifest(require("./app/manifest")),
		new MomentLocalesPlugin(),
		new webpack.DefinePlugin(envs)
	]
}
