const dotenv = require("dotenv");
const Webpack = require("webpack");
dotenv.config();

const envs = [ "WEBPUSH_PUBLIC_KEY" ].reduce((data, env) => {
	data[env] = JSON.stringify(process.env[env])
	return data;
}, {});
module.exports = { 
	plugins: [
		new Webpack.DefinePlugin(envs)
	]
}
