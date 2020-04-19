const common = require("./webpack.common");
const path = require('path');
const HTMLWebpackPlugin = require('html-webpack-plugin');

module.exports = {
    entry: [ 'react-hot-loader/patch', "./app/main.ts"],
    output: {
        publicPath: "/"
    },
    target: "web",
    mode: "development",
    module: {
        rules: [
            ...common.module.rules,
            {
                test: /\.tsx?$/,
                exclude: /node_modules/,
                use: [
                    "react-hot-loader/webpack",
                    { loader: 'awesome-typescript-loader', options: { configFileName: 'app/tsconfig.json' }}
                ]
            },
            {test: /\.scss$/, use: [ 'style-loader', 'css-loader', 'sass-loader' ]},
            {test: /\.css$/, use: [ 'style-loader', 'css-loader' ]},
        ]
    },
    plugins: [
        new HTMLWebpackPlugin({
            template: path.resolve(__dirname, "templates/index.html")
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