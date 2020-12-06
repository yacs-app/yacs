const common = require("./webpack.common");
const path = require('path');
const webpack = require("webpack");
const ForkTsCheckerWebpackPlugin = require('fork-ts-checker-webpack-plugin');

module.exports = {
    context: `${__dirname}/app`,
    entry: [
        "react-hot-loader/patch",
        "./main.tsx"
    ],
    output: {
        publicPath: "/"
    },
    target: "web",
    mode: "development",
    module: {
        rules: [
            ...common.module.rules,
            tsLoader,
            { test: /\.scss$/, use: ['style-loader', 'css-loader', 'sass-loader'] },
            { test: /\.css$/, use: ['style-loader', 'css-loader'] },
        ]
    },
    plugins: [
        new ForkTsCheckerWebpackPlugin(),
        ...common.plugins
    ],
    resolve: {
        extensions: ['.ts', '.tsx', '.js']
    },
    devServer: {
        port: 9000,
        host: "0.0.0.0",
        hot: true,
        historyApiFallback: true,
        contentBase: path.join(__dirname, 'public'),
        proxy: {
            '/api': {
                target: 'http://localhost:3000',
            },
            '/socket.io': {
                target: 'http://localhost:3000',
                ws: true
            }
        }
    }
}