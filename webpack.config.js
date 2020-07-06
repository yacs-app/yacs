const common = require("./webpack.common");
const path = require('path');
const webpack = require("webpack");
const HTMLWebpackPlugin = require('html-webpack-plugin');
const ForkTsCheckerWebpackPlugin = require('fork-ts-checker-webpack-plugin');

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
                    { targets: { browsers: "last 2 versions" } } // or whatever your project requires
                ],
                "@babel/preset-typescript",
                "@babel/preset-react"
            ],
            plugins: [
                // plugin-proposal-decorators is only needed if you're using experimental decorators in TypeScript
                "@babel/plugin-transform-runtime",
                ["@babel/plugin-proposal-class-properties", { loose: true }],
                "react-hot-loader/babel"
            ]
        }
    }
}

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
        new HTMLWebpackPlugin({
            template: path.resolve(__dirname, "templates/index.html"),
            favicon: path.resolve(__dirname, "app/assets/favicon.png"),
        }),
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