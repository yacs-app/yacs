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
var koa_router_1 = __importDefault(require("koa-router"));
var homeController = __importStar(require("./controllers/homeController"));
var conversationController = __importStar(require("./controllers/conversationController"));
var auth_1 = __importDefault(require("./middlewares/auth"));
var app = new koa_router_1.default({
    prefix: "/api"
});
app.get("/init", homeController.init);
app.use(auth_1.default());
app.get("/", homeController.index);
app.get("/conversations", conversationController.index);
app.post("/conversations", conversationController.create);
app.get("/conversations/:conversation", conversationController.find);
app.post("/conversations/:conversation/join", conversationController.join);
exports.default = app;
