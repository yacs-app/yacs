import Router from "@koa/router";
import mongoose from "mongoose";
import { cache } from "../libs/cache";
import type { Context } from "../koa";

type DependencyStatus = "up" | "down";

interface HealthDependencies {
  mongo: DependencyStatus;
  redis: DependencyStatus;
}

interface HealthReport {
  status: "ok" | "degraded";
  uptime: number;
  dependencies: HealthDependencies;
}

const TIMEOUT = 2000;

function withTimeout<T>(promise: Promise<T>) {
  return Promise.race([promise, new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), TIMEOUT))]);
}

async function check(probe: () => Promise<unknown>): Promise<DependencyStatus> {
  try {
    await withTimeout(probe());
    return "up";
  } catch {
    return "down";
  }
}

export async function health(ctx: Context) {
  const [mongo, redisStatus] = await Promise.all([
    check(async () => {
      if (mongoose.connection.readyState !== 1) {
        throw new Error("disconnected");
      }
      await mongoose.connection.db!.admin().ping();
    }),
    check(() => cache.ping()),
  ]);
  const report: HealthReport = {
    status: mongo === "up" && redisStatus === "up" ? "ok" : "degraded",
    uptime: Math.round(process.uptime()),
    dependencies: { mongo, redis: redisStatus },
  };
  ctx.set("Cache-Control", "no-store");
  ctx.status = report.status === "ok" ? 200 : 503;
  ctx.body = report;
}

export const healthRoutes = new Router({ prefix: "/api" });
healthRoutes.get("/health", health);
