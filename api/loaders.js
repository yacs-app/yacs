import dotenv from "dotenv";
import path from "path";

export const root = path.resolve(process.cwd(), "..");

dotenv.config({
    path: path.resolve(root, ".env"),
});