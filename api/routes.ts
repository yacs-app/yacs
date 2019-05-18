import Router from "koa-router";
import * as homeController from "./controllers/homeController";
import * as conversationController from "./controllers/conversationController";
import { Context } from "koa";
import auth from "./middlewares/auth";

const app = new Router({
    prefix: "/api"
});
app.get("/init", homeController.init);

app.use(auth());

app.get("/", homeController.index);
app.get("/conversations", conversationController.index);
app.post("/conversations", conversationController.create);
app.get("/conversations/:conversation", conversationController.find);
app.post("/conversations/:conversation/join", conversationController.join);

export default app;
