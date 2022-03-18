import Router from "koa-router";
import * as homeController from "./controllers/homeController";
import * as conversationController from "./controllers/conversationController";
import * as messageController from "./controllers/messageController";
import * as profileController from "./controllers/profileController";
import * as loginController from "./controllers/auth/loginController";
import * as ytdlController from "./controllers/ytdlController";
import * as deviceController from "./controllers/profile/deviceController";
import auth from "./middlewares/auth";
import bodyParser from "koa-bodyparser";
import testController from "./controllers/testController";
import multer from "koa-multer";
import compress from "koa-compress";
import { discoverRoutes } from "./modules/discover/routes";
import { labelRoutes } from "./modules/label/label.route";
import { profileRoutes } from "./modules/profile";

const upload = multer();

const app = new Router({
    prefix: "/api",
});

app.use(bodyParser());
app.use(
    compress({
        filter(type: string) {
            return /octet-stream/i.test(type);
        },
        threshold: 2048,
    })
);

app.get("/init", homeController.init);
app.get("/login/:token", loginController.loginWithTokenQuery);
app.post("/login", loginController.login);
app.post("/login/token", loginController.loginWithToken);
app.post("/login/google", auth(true), loginController.loginWithGoogle);
app.use(auth());
app.use(discoverRoutes);
app.use(labelRoutes);
app.use(profileRoutes);
app.post("/logout", loginController.logout);
app.get("/me", homeController.index);
app.get("/devices", deviceController.index);
app.post("/devices", deviceController.create);
app.delete("/devices/:device", deviceController.remove);
app.post("/connect/:user", profileController.connect);
app.delete("/account", profileController.destroy);
app.get("/profile", profileController.profile);
app.put("/profile", profileController.update);
app.put("/profile/avatar", upload.single("photo"), profileController.updateAvatar);
app.delete("/profile/avatar", profileController.removeAvatar);
app.post("/notification/subscribe", profileController.subscribeNotification);
app.post("/profile/notifications/subscribe", profileController.subscribeNotification);
app.post("/profile/notifications/setting", profileController.updateNotificationSetting);
app.put("/profile/location", profileController.updateLocation);
app.put("/profile/searchable", profileController.updateSearchable);
app.get("/ytdl/info", ytdlController.info);
app.get("/ytdl/download", ytdlController.download);
app.get("/", homeController.index);

// Conversation
app.get("/conversations", conversationController.index);
app.post("/conversations", conversationController.create);
app.get("/conversations/:conversation/users", conversationController.users);
app.post("/conversations/:conversation/messages/remove", messageController.removeMessages);
app.post("/conversations/accept", conversationController.accept);
app.put("/conversations/:conversation", conversationController.update);
app.delete("/conversations/:conversation", conversationController.remove);
app.post("/conversations/:conversation/call", messageController.call);

app.get("/conversations/:conversation", conversationController.find);
app.post("/conversations/:conversation/send-file", upload.single("file"), messageController.sendFile);
app.get("/conversations/:conversation/messages", conversationController.messages);
app.post("/conversations/:conversation/users", conversationController.addUsers);
app.delete("/conversations/:conversation/users/:user", conversationController.removeUser);
app.post("/conversations/:conversation/connect", conversationController.connect);
app.put("/messages/:message", messageController.update);
app.get("/test", testController.index);
export default app;
