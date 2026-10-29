import fs from "fs/promises";
import path from "path";
import sharp, { type ResizeOptions } from "sharp";
import { v4 as uuid } from "uuid";
import { paths, uploads } from "../config";
import { createLogger } from "./logger";

const logger = createLogger("libs/media");

const MEDIA_PREFIX = "/_media/";
const IMAGE_EXTENSIONS: Record<string, string> = {
  jpeg: "jpg",
  png: "png",
  webp: "webp",
  gif: "gif",
  avif: "avif",
};

export interface SavedImage {
  file: string;
  thumb: string;
  mime: string;
}

export function mediaFilePath(url?: string) {
  if (!url?.startsWith(MEDIA_PREFIX)) {
    return undefined;
  }
  const resolved = path.resolve(paths.media, url.slice(MEDIA_PREFIX.length));
  return resolved.startsWith(paths.media + path.sep) ? resolved : undefined;
}

export async function removeMedia(...urls: (string | undefined)[]) {
  for (const url of urls) {
    const file = mediaFilePath(url);
    if (!file) {
      continue;
    }
    await fs.unlink(file).catch((err: NodeJS.ErrnoException) => {
      if (err.code !== "ENOENT") {
        logger.error("Failed to delete media %s %o", url, err);
      }
    });
  }
}

export async function imageFormat(buffer?: Buffer) {
  if (!buffer?.length || buffer.length > uploads.maxImageKb * 1024) {
    return undefined;
  }
  try {
    const { format } = await sharp(buffer).metadata();
    return format && format in IMAGE_EXTENSIONS ? format : undefined;
  } catch {
    return undefined;
  }
}

export async function saveImage(buffer: Buffer, format: string, thumbnail: ResizeOptions): Promise<SavedImage> {
  const name = `${uuid()}.${IMAGE_EXTENSIONS[format]}`;
  await fs.mkdir(path.join(paths.media, "thumb"), { recursive: true });
  await fs.writeFile(path.join(paths.media, name), buffer);
  await sharp(buffer)
    .resize(thumbnail)
    .toFile(path.join(paths.media, "thumb", name));
  return { file: `${MEDIA_PREFIX}${name}`, thumb: `${MEDIA_PREFIX}thumb/${name}`, mime: `image/${format}` };
}
