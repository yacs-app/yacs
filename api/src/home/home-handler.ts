import type { Context } from "../koa";
import User from "../user/User";
import { faker } from "@faker-js/faker";
import * as jwt from "../libs/jwt";
import * as config from "../config";
import { authenticate, setSession } from "../auth/auth-service";
import { createLogger } from "../libs/logger";
import { vapidKeys } from "../libs/keys";

const logger = createLogger("home/controller");

export function index(ctx: Context) {
  const token = ctx.cookies.get(config.session.key);
  setSession(ctx, token!);
  ctx.body = {
    token,
    device: {
      _id: ctx.state.device._id,
      notification: Boolean(ctx.state.device.notification),
    },
    user: {
      ...ctx.state.user.toJSON(),
      authenticated: ctx.state.user.isAuthenticated,
      devices: undefined,
    },
  };
}

async function findUser(t?: string): Promise<User | null> {
  if (!t) {
    return null;
  }
  try {
    const payload = jwt.verify(t);
    if (!payload.sub) {
      return null;
    }
    const user = await User.findOne({ "devices._id": payload.sub });
    if (!user) {
      return null;
    }
    user.isAuthenticated = payload.auth;
    return user;
  } catch (e) {
    logger.debug("Failed to verify JWT token %o", e as Error);
    return null;
  }
}

export async function init(ctx: Context) {
  let token = ctx.cookies.get(config.session.key);
  let user: User | null;
  user = await findUser(token);
  if (user) {
    ctx.body = { token, user: user.payload() };
    return;
  }
  user = await User.create({ tmpName: faker.person.fullName(), isGuest: true });
  const [tokenA, device] = await authenticate(ctx, user);
  logger.info("New guest user created %s", user.id);
  ctx.body = { user: user.payload(), token: tokenA, device: { _id: device.id, notification: false } };
}

interface ClientConfig {
  vapidPublicKey: string;
  googleClientId?: string;
  maxImageKb: number;
}

export function clientConfig(ctx: Context) {
  const body: ClientConfig = {
    vapidPublicKey: vapidKeys.publicKey,
    googleClientId: config.google.clientId,
    maxImageKb: config.uploads.maxImageKb,
  };
  ctx.set("Cache-Control", "no-cache");
  ctx.body = body;
}
