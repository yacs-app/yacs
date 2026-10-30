import { random } from "./random.js";

const OBJECT_ID = /^[0-9a-f]{24}$/i;

export function objectId(): string {
  const time = Math.floor(Date.now() / 1000)
    .toString(16)
    .padStart(8, "0");
  return time + random.hex(8);
}

export function isObjectId(value: unknown): value is string {
  return typeof value === "string" && OBJECT_ID.test(value);
}
