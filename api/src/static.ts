import { createReadStream, existsSync } from "fs";
import path from "path";
import type { ServerResponse } from "http";
import type Koa from "koa";
import mount from "koa-mount";
import serve from "koa-static";
import { paths } from "./config";

const ONE_YEAR = 365 * 24 * 60 * 60 * 1000;
const API_PREFIXES = ["/api", "/socket.io", "/app/", "/media/", "/_static/"];

function setClientHeaders(res: ServerResponse, filePath: string) {
  if (filePath.includes(`${path.sep}_static${path.sep}`)) {
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    return;
  }
  res.setHeader("Cache-Control", "no-cache");
}

export function serveMedia(app: Koa) {
  app.use(mount("/media", serve(paths.media, { maxage: ONE_YEAR, index: false })));
}

export function serveClient(app: Koa) {
  if (!existsSync(path.join(paths.client, "index.html"))) {
    return false;
  }
  app.use(serve(paths.client, { index: "index.html", setHeaders: setClientHeaders }));
  return true;
}

export function serveClientFallback(app: Koa) {
  const index = path.join(paths.client, "index.html");
  app.use(async (ctx, next) => {
    await next();
    if (ctx.body !== undefined || ctx.status !== 404) {
      return;
    }
    if (!["GET", "HEAD"].includes(ctx.method) || API_PREFIXES.some((prefix) => ctx.path.startsWith(prefix))) {
      return;
    }
    if (!ctx.accepts("html")) {
      return;
    }
    ctx.type = "html";
    ctx.set("Cache-Control", "no-cache");
    ctx.body = createReadStream(index);
  });
}
