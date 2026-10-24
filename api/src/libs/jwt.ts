import jwt from "jsonwebtoken";
import { app } from "../config";

const key = app.privateKey;
interface IPayload {
  sub: string;
  iat: number;
  auth?: boolean;
}

export function sign(data: IPayload) {
  return jwt.sign(data, key);
}

export function verify(token: string): IPayload {
  return jwt.verify(token, key) as IPayload;
}
