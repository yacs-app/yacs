import type { Context } from "../koa";
import User from "../user/User";
import { faker } from "@faker-js/faker";
import * as jwt from "../libs/jwt";
import * as config from "../config";
import { authenticate, setSession } from "../auth/auth-service";
import { createLogger } from "../libs/logger";
import { vapidKeys } from "../libs/keys";
import { respond } from "../libs/proto";
import { SessionSchema } from "@yacs/dto/proto/profile";
import { sessionInit } from "../user/user-wire";

const logger = createLogger("home/controller");

export function index(ctx: Context) {
  const token = ctx.cookies.get(config.session.key);
  setSession(ctx, token!);
  respond(ctx, SessionSchema, sessionInit({ token, device: ctx.state.device, user: ctx.state.user.payload() }));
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
    respond(ctx, SessionSchema, sessionInit({ token, user: user.payload() }));
    return;
  }
  user = await User.create({ tmpName: faker.person.fullName(), isGuest: true });
  const [tokenA, device] = await authenticate(ctx, user);
  logger.info("New guest user created %s", user.id);
  respond(ctx, SessionSchema, sessionInit({ user: user.payload(), token: tokenA, device }));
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
