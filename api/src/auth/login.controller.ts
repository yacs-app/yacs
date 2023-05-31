import type { Context } from "../koa";
import User from "../user/User";
import * as config from "../config";
import moment from "moment";
import { OAuth2Client } from "google-auth-library";
import { Token } from "../token/token.schema";
import { authenticate, withSession } from "./auth-service";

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
        ...User.parseUserAgent(ctx.request.headers["user-agent"]!),
    });
    await user!.save();
    await withSession(ctx, device, user);
    return ctx.redirect("/");
};

export const loginWithGoogle = async (ctx: Context) => {
    const client = new OAuth2Client(config.google.clientId);
    const ticket = await client.verifyIdToken({
        audience: config.google.clientId,
        idToken: ctx.request.body.token,
    });
    const payload = ticket.getPayload();
    if (!payload) {
        ctx.throw(422, new Error("Could not retrieve data"));
    }
    let user = await User.findOne({
        email: payload.email,
    });

    if (user) {
        if (user.attributes.isGuest) {
            user.attributes.isGuest = false;
        }
        const [token, device] = await authenticate(ctx, user);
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
