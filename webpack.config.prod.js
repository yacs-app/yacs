const HTMLWebpackPlugin = require('html-webpack-plugin');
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
            {test: /\.tsx?$/, loader: 'awesome-typescript-loader', exclude: /node_modules/, options: { configFileName: 'webpack.tsconfig.json' }},
            {test: /\.scss$/, use: [ 'style-loader', 'css-loader', 'sass-loader' ]}
        ]
    },
    plugins: [
        new HTMLWebpackPlugin({
            title: "Yet another chating software",
            meta: {
                author: "Adil <adil.sudo@gmail.com>",
                viewport: "width=device-width, initial-scale=1.0"
            }
        })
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