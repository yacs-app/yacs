import type { Context, Next } from "koa";
import { session } from "../config";
import * as jwt from "../libs/jwt";
import User from "../user/User";
import { createLogger } from "../libs/logger";

const logger = createLogger("auth/middleware");

export async function validate(token: string) {
  if (!token) {
    logger.debug("No authentication token provided");
    throw new Error("Authentication token is not valid");
  }
  const payload = jwt.verify(token);
  if (!payload.sub) {
    logger.warn("JWT payload missing sub claim");
    throw new Error("Invalid payload");
  }
  const user = await User.findOne({ "devices._id": payload.sub });
  if (!user) {
    logger.warn("User not found for device %s", payload.sub);
    throw new Error("User not exists");
  }
  const device = user.devices.id(payload.sub);
  return { user, device };
};

export default (isOptional = false) => {
  return async (ctx: Context, next: Next) => {
    try {
      const data = await validate(ctx.cookies.get(session.key)!);
      ctx.state.user = data.user;
      ctx.state.device = data.device;
    } catch (err: any) {
      logger.debug("Authentication failed %s", err.message);
      if (!isOptional) {
        ctx.throw(401, err.message);
      }
    }
    await next();
  };
};
