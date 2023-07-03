import type { Context } from "../koa";
import User from "../user/User";
import faker from "faker";
import * as jwt from "../libs/jwt";
import moment from "moment";
import * as config from "../config";

const sessionToken = (ctx: Context, token: string) => {
    ctx.cookies.set(config.session.key, token!, {
        httpOnly: false,
        expires: moment().add(1, "month").toDate(),
        path: "/",
    });
};

export const index = (ctx: Context) => {
    const token = ctx.cookies.get(config.session.key);
    sessionToken(ctx, token!);
    ctx.body = {
        token,
        device: {
            _id: ctx.state.device._id,
            notification: Boolean(ctx.state.device.notification),
        },
        user: {
            ...ctx.state.user.toJSON(),
            authenticated: ctx.state.user.isAuthenticated,
            devices: undefined,
        },
    };
};

const findUser = async (t?: string): Promise<User | null> => {
    if (!t) {
        return null;
    }
    try {
        const payload = jwt.verify(t);
        if (!payload.sub) {
            return null;
        }
        const user = await User.findOne({ "devices._id": payload.sub });
        if (!user) {
            return null;
        }
        user.isAuthenticated = payload.auth;
        return user;
    } catch (e) {
        return null;
    }
};

export const init = async (ctx: Context) => {
    let token = ctx.cookies.get(config.session.key);
    let user: User | null;
    user = await findUser(token);
    if (user) {
        ctx.body = { token, user: user.payload() };
        return;
    }
    user = await User.create({ tmpName: faker.name.findName(), isGuest: true });
    const device = await user.addDevice(ctx.ip, ctx.headers["user-agent"]);
    token = jwt.sign({ sub: device.id, iat: Date.now() });
    sessionToken(ctx, token!);
    ctx.body = { user: user.payload(), token, device: { _id: device.id, notification: false } };
};
