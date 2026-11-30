import type { Context } from "../koa";
import User from "../user/User";
import type { DeviceOwner } from "../user/user-model";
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

async function findSession(token?: string): Promise<DeviceOwner | null> {
  if (!token) {
    return null;
  }
  try {
    const payload = jwt.verify(token);
    if (!payload.sub) {
      return null;
    }
    const owner = await User.findDeviceById(payload.sub);
    if (!owner) {
      return null;
    }
    owner.user.isAuthenticated = payload.auth;
    return owner;
  } catch (e) {
    logger.debug("Failed to verify JWT token %o", e as Error);
    return null;
  }
}

export async function init(ctx: Context) {
  const token = ctx.cookies.get(config.session.key);
  const session = await findSession(token);
  if (session) {
    respond(ctx, SessionSchema, sessionInit({ token, user: session.user.payload(), device: session.device }));
    return;
  }
  const user = await User.create({ tmpName: faker.person.fullName(), isGuest: true });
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
