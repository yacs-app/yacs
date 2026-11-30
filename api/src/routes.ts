import Router from "@koa/router";
import bodyParser from "koa-bodyparser";
import multer from "@koa/multer";
import type { Middleware } from "koa";
import { uploads } from "./config";

import * as homeController from "./home/home-handler";
import * as conversationController from "./conversation/conversation-handler";
import * as messageController from "./message/message-handler";
import * as profileController from "./profile/profile-handler";
import * as loginController from "./auth/login-handler";
import * as deviceController from "./profile/device-handler";

import auth from "./auth/auth-middleware";
import { discoverRoutes } from "./discover/routes";
import { labelRoutes } from "./label/label-route";
import { profileRoutes } from "./profile";
import { call, iceServers, reject } from "./call/call-handler";
import { userRoutes } from "./user/user-router";
import { sendEnvelope } from "./envelope/envelope-handler";

const upload = multer({ limits: { fileSize: uploads.maxImageKb * 1024, files: 1 } });

function isTooLarge(err: unknown) {
  return err instanceof Error && "code" in err && err.code === "LIMIT_FILE_SIZE";
}

function singleUpload(field: string): Middleware {
  const handler = upload.single(field);
  return async (ctx, next) => {
    try {
      await handler(ctx, next);
    } catch (err) {
      if (isTooLarge(err)) {
        return ctx.throw(413, `Image must be smaller than ${Math.round(uploads.maxImageKb / 1024)} MB`);
      }
      throw err;
    }
  };
}

const app = new Router({
  prefix: "/api",
});

app.use(bodyParser());

app.get("/init", homeController.init);
app.get("/config", homeController.clientConfig);
app.get("/login/:token", loginController.loginWithTokenQuery);
app.post("/login/google", auth(true), loginController.loginWithGoogle);
app.use(auth() as any);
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
app.put("/profile/avatar", singleUpload("photo"), profileController.updateAvatar);
app.delete("/profile/avatar", profileController.removeAvatar);
app.post("/notification/subscribe", profileController.subscribeNotification);
app.post("/profile/notifications/subscribe", profileController.subscribeNotification);
app.post("/profile/notifications/setting", profileController.updateNotificationSetting);
app.put("/profile/location", profileController.updateLocation);
app.put("/profile/searchable", profileController.updateSearchable);
app.get("/", homeController.index);

// Conversation
app.get("/conversations", conversationController.index);
app.post("/conversations", conversationController.create);
app.get("/conversations/:conversation/users", conversationController.users);
app.post("/conversations/:conversation/messages/remove", messageController.removeMessages);
app.post("/conversations/:conversation/messages/synced", messageController.markSynced);
app.post("/conversations/accept", conversationController.accept);
app.put("/conversations/:conversation", conversationController.update);
app.delete("/conversations/:conversation", conversationController.remove);
app.post("/conversations/:conversation/call", call);
app.get("/calls/ice-servers", iceServers);
app.post("/calls/:message/reject", reject);

app.get("/conversations/:conversation", conversationController.find);
app.post("/conversations/:conversation/send-file", singleUpload("file"), messageController.sendFile);
app.get("/conversations/:conversation/messages", conversationController.messages);
app.post("/conversations/:conversation/users", conversationController.addUsers);
app.delete("/conversations/:conversation/users/:user", conversationController.removeUser);
app.post("/conversations/:conversation/connect", conversationController.connect);
app.put("/messages/:message", messageController.update);
app.post("/envelopes", sendEnvelope);

export { app };
