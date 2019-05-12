const HTMLWebpackPlugin = require('html-webpack-plugin');
module.exports = {
    entry: "./app/main.ts",
    output: {
        publicPath: "/"
    },
    target: "web",
    mode: "development",
    module: {
        rules: [
            {test: /\.tsx?$/, use: 'awesome-typescript-loader', exclude: /node_modules/},
            {test: /\.scss$/, use: [ 'style-loader', 'css-loader', 'sass-laoder' ]}
        ]
    },
    plugins: [
        new HTMLWebpackPlugin({
            title: "Yet another chating software"
        })
    ],
    resolve: {
        extensions: ['.ts', '.tsx', '.js']
    },
    devServer: {
        port: 9000
    }
}