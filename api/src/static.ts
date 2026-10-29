import path, { sep } from "path";
import type { ServerResponse } from "http";
import type { Middleware } from "koa";
import compose from "koa-compose";
import serve from "koa-static";
import { root } from "./config";

const clientPath = path.resolve(root, "app/dist");

const RESERVED_ROOTS = new Set(["/api", "/socket.io", "/app", "/_media"]);

function isReservedPath(pathname: string): boolean {
  const slash = pathname.indexOf("/", 1);
  const root = slash === -1 ? pathname : pathname.slice(0, slash);
  return RESERVED_ROOTS.has(root);
}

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

  const clientServe = serve(clientPath, {
    index: "index.html",
    setHeaders: setClientHeaders,
  });

  const clientMiddleware: Middleware = async (ctx, next) => {
    if (isReservedPath(ctx.path)) {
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
    if (isReservedPath(ctx.path)) {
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

  return compose([fallbackMiddleware, clientMiddleware]);
}


