const common = require("./webpack.common");
const path = require('path');
const HTMLWebpackPlugin = require('html-webpack-plugin');
const { InjectManifest } = require('workbox-webpack-plugin');

module.exports = {
    entry: "./app/main.ts",
    output: {
        publicPath: "/"
    },
    target: "web",
    mode: "development",
    module: {
        rules: [
            ...common.module.rules,
            {test: /\.tsx?$/, loader: 'awesome-typescript-loader', exclude: /node_modules/, options: { configFileName: 'app/tsconfig.json' }},
            {test: /\.scss$/, use: [ 'style-loader', 'css-loader', 'sass-loader' ]},
            {test: /\.css$/, use: [ 'style-loader', 'css-loader' ]},
        ]
    },
    plugins: [
        new HTMLWebpackPlugin({
            template: path.resolve(__dirname, "templates/index.html"),
            favicon: path.resolve(__dirname, "app/assets/favicon.png"),
        }),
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