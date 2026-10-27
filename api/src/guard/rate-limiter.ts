import ratelimit from "koa-ratelimit";
import type { Middleware } from "koa";
import { cache } from "../libs/cache";
import { rateLimit } from "../config";

export function rateLimiter(): Middleware {
  if (!rateLimit.enabled) {
    return (_ctx, next) => next();
  }
  return ratelimit({
    driver: "redis",
    db: cache as unknown as ratelimit.MiddlewareOptions["db"],
    duration: rateLimit.windowSeconds * 1000,
    errorMessage: "Sometimes You Just Have to Slow Down.",
    id: (ctx) => ctx.ip,
    headers: {
      remaining: "Rate-Limit-Remaining",
      reset: "Rate-Limit-Reset",
      total: "Rate-Limit-Total",
    },
    max: rateLimit.max,
    disableHeader: false,
  });
}
