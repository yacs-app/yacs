import Router from "koa-router";
import * as homeController from "./modules/home.controller";
import * as conversationController from "./modules/conversation/conversation.controller";
import * as messageController from "./modules/message/message.controller";
import * as profileController from "./modules/profile/profile.controller";
import * as loginController from "./modules/auth/login.controller";
import * as ytdlController from "./modules/downloader/ytdlController";
import * as deviceController from "./modules/profile/device.controller";
import auth from "./modules/auth/auth.middleware";
import bodyParser from "koa-bodyparser";
import multer from "koa-multer";
import compress from "koa-compress";
import { discoverRoutes } from "./modules/discover/routes";
import { labelRoutes } from "./modules/label/label.route";
import { profileRoutes } from "./modules/profile";
import { call } from "./modules/call/call.controller";
import { userRoutes } from "./modules/user/user.router";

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
app.post("/login/token", loginController.loginWithToken);
app.post("/login/google", auth(true), loginController.loginWithGoogle);
app.use(auth());
app.use(discoverRoutes);
app.use(labelRoutes);
app.use(profileRoutes);
app.use("/users", userRoutes);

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
app.post("/conversations/:conversation/call", call);

app.get("/conversations/:conversation", conversationController.find);
app.post("/conversations/:conversation/send-file", upload.single("file"), messageController.sendFile);
app.get("/conversations/:conversation/messages", conversationController.messages);
app.post("/conversations/:conversation/users", conversationController.addUsers);
app.delete("/conversations/:conversation/users/:user", conversationController.removeUser);
app.post("/conversations/:conversation/connect", conversationController.connect);
app.put("/messages/:message", messageController.update);
export default app;
