import { createReadStream } from "fs";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import type { Middleware } from "koa";
import sharp from "sharp";
import { z } from "zod";
import { ONE_DAY, ONE_SECOND } from "@yacs/utils/time";
import { daily } from "../libs/scheduler";
import { random } from "@yacs/utils/random";

const SUPPORTED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif", ".svg"]);
const THIRTY_DAYS_MS = 30 * ONE_DAY;
const THIRTY_DAYS_SECONDS = THIRTY_DAYS_MS / ONE_SECOND;

const querySchema = z.object({
  w: z.coerce.number().int().min(16).max(4096).optional(),
  q: z.coerce.number().int().min(1).max(100).optional(),
});

export function cacheKey(file: string, width?: number, quality?: number): string {
  const ext = path.extname(file);
  const base = path.basename(file, ext);
  let suffix = "";
  if (width) suffix += `_w${width}`;
  if (quality) suffix += `_q${quality}`;
  return `${base}${suffix}${ext}`;
}

export function tmpFile(filePath: string): string {
  return `${filePath}.${random.hex(8)}.tmp`;
}

export interface TransformOptions {
  width?: number;
  quality?: number;
  ext: string;
}

export async function transformImage(inputPath: string, outputPath: string, options: TransformOptions): Promise<void> {
  const { width, quality, ext } = options;
  let transformer = sharp(inputPath);

  if (width) {
    transformer = transformer.resize({ width, withoutEnlargement: true });
  }

  if (quality) {
    const extType = ext.toLowerCase().replace(".", "");
    if (extType === "jpg" || extType === "jpeg") {
      transformer = transformer.jpeg({ quality });
    } else if (extType === "webp") {
      transformer = transformer.webp({ quality });
    } else if (extType === "avif") {
      transformer = transformer.avif({ quality });
    } else if (extType === "png") {
      transformer = transformer.png({ quality });
    }
  }

  await transformer.toFile(outputPath);
}

export async function cleanupCache(dir: string, maxAgeMs = THIRTY_DAYS_MS): Promise<void> {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    const now = Date.now();
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await cleanupCache(fullPath, maxAgeMs);
      } else if (entry.isFile()) {
        try {
          const stat = await fs.stat(fullPath);
          if (now - stat.mtimeMs > maxAgeMs) {
            await fs.unlink(fullPath);
          }
        } catch {
          // File may have already been removed
        }
      }
    }
  } catch {
    // Directory might not exist yet
  }
}

export function image(pathname: string, root: URL): Middleware {
  if (root.protocol !== "file:") {
    throw new Error(`image middleware root scheme "${root.protocol}" is not supported, use file://`);
  }

  const rootDir = path.resolve(fileURLToPath(root));
  const cacheDir = path.join(rootDir, ".cache");

  daily(() => {
    cleanupCache(cacheDir);
  });

  return async (ctx, next) => {
    if (ctx.method !== "GET" && ctx.method !== "HEAD") {
      return next();
    }

    if (!ctx.path.startsWith(`${pathname}/`)) {
      return next();
    }

    const relPath = ctx.path.slice(pathname.length + 1);
    if (!relPath) {
      return next();
    }

    const originalFile = path.resolve(rootDir, relPath);
    let originalStat;
    try {
      originalStat = await fs.stat(originalFile);
      if (!originalStat.isFile()) {
        return next();
      }
    } catch {
      return next();
    }

    const ext = path.extname(originalFile).toLowerCase();
    if (!SUPPORTED_EXTENSIONS.has(ext)) {
      return next();
    }

    // Parse and validate query parameters with Zod
    const parsed = querySchema.safeParse(ctx.query);
    if (!parsed.success) {
      return ctx.throw(400, "Invalid image parameters");
    }

    const { w: width, q: quality } = parsed.data;

    // If no transformation requested or SVG, serve original directly
    if ((!width && !quality) || ext === ".svg") {
      ctx.status = 200;
      ctx.type = ext;
      ctx.set("Cache-Control", `public, max-age=${THIRTY_DAYS_SECONDS}, immutable`);
      ctx.lastModified = originalStat.mtime;
      if (ctx.method === "HEAD") {
        ctx.length = originalStat.size;
        return;
      }
      ctx.length = originalStat.size;
      ctx.body = createReadStream(originalFile);
      return;
    }

    // Build cached file path
    const cacheFileName = cacheKey(originalFile, width, quality);
    const dir = path.dirname(relPath);
    const targetCacheDir = dir === "." ? cacheDir : path.join(cacheDir, dir);
    const cachedFile = path.join(targetCacheDir, cacheFileName);

    // Serve from cache if already generated and within TTL
    try {
      const cachedStat = await fs.stat(cachedFile);
      if (cachedStat.isFile()) {
        if (Date.now() - cachedStat.mtimeMs > THIRTY_DAYS_MS) {
          await fs.unlink(cachedFile).catch(() => {});
        } else {
          ctx.status = 200;
          ctx.type = ext;
          ctx.set("Cache-Control", `public, max-age=${THIRTY_DAYS_SECONDS}, immutable`);
          ctx.lastModified = cachedStat.mtime;
          if (ctx.method === "HEAD") {
            ctx.length = cachedStat.size;
            return;
          }
          ctx.length = cachedStat.size;
          ctx.body = createReadStream(cachedFile);
          return;
        }
      }
    } catch {
      // Cache miss, proceed to generate
    }

    // Generate resized/transformed image using Sharp in dedicated function
    await fs.mkdir(targetCacheDir, { recursive: true });
    const temp = tmpFile(cachedFile);

    try {
      await transformImage(originalFile, temp, { width, quality, ext });
      await fs.rename(temp, cachedFile);
    } catch (err) {
      await fs.unlink(temp).catch(() => {});
      throw err;
    }

    const stat = await fs.stat(cachedFile);
    ctx.status = 200;
    ctx.type = ext;
    ctx.set("Cache-Control", `public, max-age=${THIRTY_DAYS_SECONDS}, immutable`);
    ctx.lastModified = stat.mtime;
    if (ctx.method === "HEAD") {
      ctx.length = stat.size;
      return;
    }
    ctx.length = stat.size;
    ctx.body = createReadStream(cachedFile);
  };
}

export default image;
