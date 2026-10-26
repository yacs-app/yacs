import jwt from "jsonwebtoken";
import { app } from "../config";

const key = app.key;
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

const ticketKey = `${key}:peer-ticket`;
const TICKET_TTL = "5m";

export interface IPeerTicket {
  sub: string;
  dev: string;
  to: string;
}

export function signPeerTicket(data: IPeerTicket) {
  return jwt.sign(data, ticketKey, { expiresIn: TICKET_TTL });
}

export function verifyPeerTicket(token: string): IPeerTicket | null {
  try {
    return jwt.verify(token, ticketKey) as IPeerTicket;
  } catch {
    return null;
  }
}
