const HTMLWebpackPlugin = require('html-webpack-plugin');
const common = require("./webpack.common");

const path = require('path');
module.exports = {
    entry: "./app/main.ts",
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
            {test: /\.tsx?$/, loader: 'awesome-typescript-loader', exclude: /node_modules/, options: { configFileName: 'app/tsconfig.json' }},
            {test: /\.scss$/, use: [ 'style-loader', 'css-loader', 'sass-loader' ]},
        ]
    },
    plugins: [
        new HTMLWebpackPlugin({
            template: path.resolve(__dirname, "templates/index.html"),
            favicon: path.resolve(__dirname, "app/assets/favicon.png")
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