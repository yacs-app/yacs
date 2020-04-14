import Router from "koa-router";
import * as homeController from "./controllers/homeController";
import * as conversationController from "./controllers/conversationController";
import * as profileController from "./controllers/profileController";
import { Context } from "koa";
import auth from "./middlewares/auth";
import bodyParser from "koa-bodyparser";

const app = new Router({
    prefix: "/api"
});

app.use(bodyParser());
app.get("/init", homeController.init);

app.use(auth());
app.get("/profile", profileController.profile);
app.put("/profile", profileController.update);
app.post("/notification/subscribe", profileController.subscribeNotification);
app.post("/profile/notifications/subscribe", profileController.subscribeNotification);
app.post("/profile/notifications/setting", profileController.updateNotificationSetting);
app.get("/", homeController.index);
app.get("/conversations", conversationController.index);
app.post("/conversations", conversationController.create);
app.delete("/conversations/:conversation", conversationController.remove);
app.get("/conversations/:conversation", conversationController.find);
app.post("/conversations/:conversation/join", conversationController.join);

export default app;
