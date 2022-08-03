import type { Context } from "../../koa";
import bcrypt from "bcrypt";
import User from "../../models/User";
import * as config from "../../config";
import moment from "moment";
import { OAuth2Client } from "google-auth-library";
import { Token } from "../../modules/token/token.schema";

export const login = async (ctx: Context) => {
    const { id, password } = ctx.request.body;
    const user = await User.findById(id);
    if (!user) {
        ctx.throw(422, "Login is not possible");
    }
    if (!bcrypt.compare(password, user.attributes.password!)) {
        ctx.throw(422, "Login is not possible");
    }
    const token = await user.createSession(ctx.ip, ctx.request.headers["user-agent"]);
    ctx.cookies.set(config.session.key, token, {
        path: "/",
        httpOnly: false,
        expires: moment().add(1, "month").toDate(),
    });

    ctx.body = { token, user: user.payload() };
};

export const loginWithToken = (ctx: Context) => {
    const token = ctx.request.body.token;
    ctx.cookies.set(config.session.key, token, {
        path: "/",
        httpOnly: false,
        expires: moment().add(1, "month").toDate(),
    });
    ctx.body = { token };
};

export const loginWithTokenQuery = async (ctx: Context) => {
    const payload = await Token.use(ctx.params.token);
    if (!payload) {
        ctx.throw(404);
    }
    const [device, user] = await User.findDeviceById(payload.deviceId);
    if (!device) {
        ctx.throw(404);
    }
    device.ip = ctx.ip;
    Object.assign(device, {
        ip: ctx.ip,
        ...User.parseUserAgent(ctx.request.headers["user-agent"]),
    });
    await user!.save();
    const token = User.createToken(device);
    ctx.cookies.set(config.session.key, token, {
        path: "/",
        httpOnly: false,
        expires: moment().add(1, "month").toDate(),
    });
    return ctx.redirect("/");
};

export const loginWithGoogle = async (ctx: Context) => {
    try {
        const client = new OAuth2Client(config.google.clientId);
        const ticket = await client.verifyIdToken({
            audience: config.google.clientId,
            idToken: ctx.request.body.token,
        });
        const payload = ticket.getPayload()!;
        let user = await User.findOne({
            email: payload.email,
        });

        if (user) {
            if (user.attributes.isGuest) {
                user.attributes.isGuest = false;
            }
            const device = await user.addDevice(ctx.ip, ctx.headers["user-agent"]);
            const token = await user.sessionToken(device);
            ctx.cookies.set(config.session.key, token, {
                path: "/",
                httpOnly: false,
                expires: moment().add(1, "month").toDate(),
            });
            ctx.body = { user: user.payload(), token, device };
            return;
        }
        user = ctx.state.user;
        user.attributes.email = payload.email!;
        user.attributes.isGuest = false;
        if (!user.attributes.name) {
            user.attributes.name = payload.name;
        }
        await user.attributes.save();
        ctx.body = { user: user.payload(), device: ctx.state.device };
    } catch (err: any) {
        ctx.throw(422, { message: err.message });
    }
};

export const logout = async (ctx: Context) => {
    ctx.cookies.set(config.session.key, "", {
        expires: moment().subtract(1, "day").toDate(),
    });
    await ctx.state.user.removeDevice(ctx.state.device._id);
    ctx.body = {
        status: "ok",
    };
};
