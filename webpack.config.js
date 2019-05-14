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
<<<<<<< HEAD
            {test: /\.tsx?$/, use: 'awesome-typescript-loader', exclude: /node_modules/},
            {test: /\.scss$/, use: [ 'style-loader', 'css-loader', 'sass-loader' ]}
=======
            {test: /\.tsx?$/, loader: 'awesome-typescript-loader', exclude: /node_modules/, options: { configFileName: 'webpack.tsconfig.json' }},
            {test: /\.scss$/, use: [ 'style-loader', 'css-loader', 'sass-laoder' ]}
>>>>>>> 8b7da7b0c9a144d5171211570a02bb15d2047e29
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
    devServer: {
        port: 9000
    }
}