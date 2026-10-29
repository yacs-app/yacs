import { existsSync } from "fs";
import path, { sep } from "path";
import type { ServerResponse } from "http";
import type { Middleware } from "koa";
import compose from "koa-compose";
import mount from "koa-mount";
import serve from "koa-static";
import { root, paths } from "./config";
import { ONE_YEAR } from "./libs/datetime";

const clientPath = path.resolve(root, "app/dist");
const hasClient = existsSync(path.join(clientPath, "index.html"));

const RESERVED_PREFIXES = ["/api", "/socket.io", "/app/", "/_media"];

function setClientHeaders(res: ServerResponse, filePath: string) {
  if (filePath.includes(`${sep}_static${sep}`)) {
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    return;
  }
  if (path.basename(filePath) === "sw.js") {
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    return;
  }
  res.setHeader("Cache-Control", "no-cache");
}

export function $static(): Middleware {
  const mediaMiddleware = mount("/_media", serve(paths.media, { maxage: ONE_YEAR, index: false }));

  if (!hasClient) {
    return mediaMiddleware;
  }

  const clientServe = serve(clientPath, {
    index: "index.html",
    setHeaders: setClientHeaders,
  });

  const clientMiddleware: Middleware = async (ctx, next) => {
    if (RESERVED_PREFIXES.some((prefix) => ctx.path.startsWith(prefix))) {
      return next();
    }
    return clientServe(ctx, next);
  };

  const fallbackMiddleware: Middleware = async (ctx, next) => {
    await next();
    if (ctx.body !== undefined || ctx.status !== 404) {
      return;
    }
    if (!["GET", "HEAD"].includes(ctx.method)) {
      return;
    }
    if (RESERVED_PREFIXES.some((prefix) => ctx.path.startsWith(prefix))) {
      return;
    }
    const ext = path.extname(ctx.path);
    if (ext && ext !== ".html") {
      return;
    }
    if (!ctx.accepts("html")) {
      return;
    }
    const prev = ctx.path;
    ctx.path = "/index.html";
    try {
      await clientServe(ctx, async () => {});
    } finally {
      ctx.path = prev;
    }
  };

  return compose([mediaMiddleware, fallbackMiddleware, clientMiddleware]);
}


