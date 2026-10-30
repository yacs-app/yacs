import fs from "fs/promises";
import path from "path";
import sharp, { type ResizeOptions } from "sharp";
import { random } from "@yacs/utils/random";
import { fileURLToPath } from "url";
import { paths, uploads } from "../config";
import { createLogger } from "./logger";

const logger = createLogger("libs/media");

const MEDIA_PREFIX = "/_media/img/";
const IMAGE_EXTENSIONS: Record<string, string> = {
  jpeg: "jpg",
  png: "png",
  webp: "webp",
  gif: "gif",
  avif: "avif",
};

const mediaDir = path.resolve(fileURLToPath(paths.media));

export interface SavedImage {
  file: string;
  thumb: string;
  mime: string;
}

export function mediaFilePath(url?: string) {
  if (!url?.startsWith(MEDIA_PREFIX)) {
    return undefined;
  }
  const clean = url.split("?")[0];
  const resolved = path.resolve(mediaDir, clean.slice(MEDIA_PREFIX.length));
  return resolved.startsWith(mediaDir + path.sep) ? resolved : undefined;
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

export async function saveImage(buffer: Buffer, format: string, thumbnail?: ResizeOptions): Promise<SavedImage> {
  const name = `${random.hex(16)}.${IMAGE_EXTENSIONS[format]}`;
  await fs.mkdir(mediaDir, { recursive: true });
  await fs.writeFile(path.join(mediaDir, name), buffer);
  const file = `${MEDIA_PREFIX}${name}`;
  const width = thumbnail?.width ?? 100;
  return { file, thumb: `${file}?w=${width}`, mime: `image/${format}` };
}
