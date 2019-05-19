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
    devServer: {
        port: 9000,
        host: "0.0.0.0",
        hot: true,
        historyApiFallback: true,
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