"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (Object.hasOwnProperty.call(mod, k)) result[k] = mod[k];
    result["default"] = mod;
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
var http_1 = __importDefault(require("http"));
var koa_1 = __importDefault(require("koa"));
var socket_io_1 = __importDefault(require("socket.io"));
var routes_1 = __importDefault(require("./routes"));
var config = __importStar(require("./config"));
var koa_static_1 = __importDefault(require("koa-static"));
var debug = console.log.bind(console);
var app = new koa_1.default();
var server = http_1.default.createServer(app.callback());
exports.io = socket_io_1.default(server);
var historyApiFallback = require('koa-history-api-fallback');
// Connecting to mongodb
require("./models/connection");
var socket_1 = __importDefault(require("./socket"));
var socket_auth_1 = __importDefault(require("./middlewares/socket-auth"));
app.use(historyApiFallback());
exports.io.use(socket_auth_1.default());
socket_1.default(exports.io);
app.use(routes_1.default.routes());
app.use(routes_1.default.allowedMethods());
app.use(koa_static_1.default('public'));
server.listen(config.app.port, function () {
    debug("Server is lisening on %s", config.app.port);
});
