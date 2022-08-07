import jwt from "jsonwebtoken";
import { app } from "../config";

const key = app.privateKey;
interface IPayload {
    sub: string;
    iat: number;
    auth?: boolean;
}

export const sign = (data: IPayload) => jwt.sign(data, key);

export const verify = (token: string): IPayload => jwt.verify(token, key) as IPayload;
