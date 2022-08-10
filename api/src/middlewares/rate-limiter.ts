import ratelimit from "koa-ratelimit";
import Redis from "ioredis";
import { database as config } from "../config";
export function rateLimiter() {
    return ratelimit({
        driver: "redis",
        db: new Redis({ host: config.redis }),
        duration: 60000,
        errorMessage: "Sometimes You Just Have to Slow Down.",
        id: (ctx) => ctx.ip,
        headers: {
            remaining: "Rate-Limit-Remaining",
            reset: "Rate-Limit-Reset",
            total: "Rate-Limit-Total",
        },
        max: 100,
        disableHeader: false,
    });
}
