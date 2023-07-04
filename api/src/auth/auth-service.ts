import moment from "moment";
import type { Context } from "../koa";
import { session } from "../config";
import type User from "../user/User";
import type { IDevice } from "../user/User";

export function setSession(ctx: Context, token: string) {
    ctx.cookies.set(session.key, token, {
        path: "/",
        httpOnly: false,
        expires: moment().add(1, "month").toDate(),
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
