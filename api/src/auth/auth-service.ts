import { addDays } from "date-fns";
import type { Context } from "../koa";
import { session } from "../config";
import type User from "../user/User";
import type { IDevice } from "../user/User";

export function setSession(ctx: Context, token: string) {
  ctx.cookies.set(session.key, token, {
    path: "/",
    httpOnly: false,
    secure: session.secure,
    expires: addDays(new Date(), session.days),
  });
}

export async function withSession(ctx: Context, device: IDevice, user: User) {
  const token = user.sessionToken(device);
  setSession(ctx, token);
  return token;
}

export async function authenticate(ctx: Context, user: User) {
  const device = await user.addDevice(ctx.ip, ctx.headers["user-agent"]);
  const token = await withSession(ctx, device, user);
  return [token, device] as const;
}
