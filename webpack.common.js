const dotenv = require("dotenv");
dotenv.config();
const path = require('path');
const webpack = require("webpack");
const workbox = require('workbox-webpack-plugin');

const envs = [ "WEBPUSH_PUBLIC_KEY" ].reduce((data, env) => {
	data[env] = JSON.stringify(process.env[env])
	return data;
}, {});

module.exports = { 
	plugins: [
		new workbox.InjectManifest({
            swSrc: path.resolve(__dirname, 'app/service-worker.js'),
        }),
		new webpack.DefinePlugin(envs)
	]
}
