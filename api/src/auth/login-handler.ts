import type { Context } from "../koa";
import User from "../user/User";
import * as config from "../config";
import { subDays } from "date-fns";
import { OAuth2Client } from "google-auth-library";
import { Token } from "../token/token-schema";
import { authenticate, withSession } from "./auth-service";
import { createLogger } from "../libs/logger";
import { respond } from "../libs/proto";
import { SessionSchema } from "@yacs/dto/proto/profile";
import { sessionInit } from "../user/user-wire";

const logger = createLogger("auth/login");

export async function loginWithTokenQuery(ctx: Context) {
  const payload = await Token.use(ctx.params.token);
  if (!payload) {
    logger.warn("Invalid token used for login %s", ctx.params.token);
    ctx.throw(404);
  }
  const owner = await User.findDeviceById(payload.deviceId);
  if (!owner) {
    logger.warn("Device not found for token login %s", payload.deviceId);
    ctx.throw(404);
  }
  const { user, device } = owner;
  Object.assign(device, {
    ip: ctx.ip,
    ...User.parseUserAgent(ctx.request.headers["user-agent"] ?? ""),
  });
  await user.save();
  await withSession(ctx, device, user);
  logger.info("User logged in with token %s", user.id);
  return ctx.redirect("/");
}

export async function loginWithGoogle(ctx: Context) {
  const clientId = config.google.clientId;
  if (!clientId) {
    ctx.throw(503, "Google login is not configured");
  }
  const client = new OAuth2Client(clientId);
  const ticket = await client.verifyIdToken({
    audience: clientId,
    idToken: ctx.request.body.token,
  });
  const payload = ticket.getPayload();
  if (!payload) {
    logger.error("Failed to retrieve Google OAuth payload");
    ctx.throw(422, new Error("Could not retrieve data"));
  }
  let user = await User.findOne({
    email: payload.email,
  });

  if (user) {
    if (user.attributes.isGuest) {
      user.attributes.isGuest = false;
    }
    const [token, device] = await authenticate(ctx, user);
    logger.info("Existing user logged in with Google %s", user.id);
    respond(ctx, SessionSchema, sessionInit({ user: user.payload(), token, device }));
    return;
  }
  user = ctx.state.user;
  user.attributes.email = payload.email!;
  user.attributes.isGuest = false;
  if (!user.attributes.name) {
    user.attributes.name = payload.name;
  }
  await user.attributes.save();
  logger.info("Guest user converted to Google user %s", user.id);
  respond(ctx, SessionSchema, sessionInit({ user: user.payload(), device: ctx.state.device }));
}

export async function logout(ctx: Context) {
  ctx.cookies.set(config.session.key, "", {
    expires: subDays(new Date(), 1),
  });
  await ctx.state.user.removeDevice(ctx.state.device._id);
  logger.info("User logged out %s", ctx.state.user.id);
  ctx.body = {
    status: "ok",
  };
}
