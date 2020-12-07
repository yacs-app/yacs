const HTMLWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require("mini-css-extract-plugin");
const common = require("./webpack.common");

const path = require('path');
module.exports = {
    context: `${__dirname}/app`,
    entry: "./main.tsx",
    output: {
        filename: "[name]-[hash].js",
        publicPath: "/",
        path: path.resolve(__dirname, "public")
    },
    target: "web",
    mode: "production",
    module: {
        rules: [
            ...common.module.rules,
            { test: /\.scss$/, use: [MiniCssExtractPlugin.loader, 'css-loader', 'sass-loader'] },
            { test: /\.css$/, use: ['style-loader', 'css-loader'] },
        ]
    },
    plugins: [
        new workbox.InjectManifest({
			swSrc: path.resolve(__dirname, 'app/service-worker.js'),
		}),
        new MiniCssExtractPlugin({
            // Options similar to the same options in webpackOptions.output
            // both options are optional
            filename: '[name]-[hash].css',
            chunkFilename: '[id].css',
        }),
        ...common.plugins
    ],
    resolve: {
        extensions: ['.ts', '.tsx', '.js']
    },
    optimization: {
        splitChunks: {
            chunks: 'all'
        }
    }
}
