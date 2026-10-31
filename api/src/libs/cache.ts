import { Redis } from "ioredis";
import { database } from "../config";

export const cache = new Redis(database.redis, { lazyConnect: true });
