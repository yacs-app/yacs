import type { Context } from "../../koa";
import bcrypt from "bcrypt";
import User from "../../models/User";
import * as config from "../../config";
import moment from "moment";
import { OAuth2Client } from "google-auth-library";

export const login = async (ctx: Context) => {
    const { id, password } = ctx.request.body;
    const user = await User.findById(id);
    if (!user) {
        ctx.throw(422, "Login is not possible");
    }
    if (!bcrypt.compare(password, user.attributes.password!)) {
        ctx.throw(422, "Login is not possible");
    }
    const token = await user.createSession(ctx.ip, ctx.request.headers["user-agent"], true);
    user.isAuthenticated = true;
    ctx.cookies.set(config.session.key, token, {
        path: "/",
        httpOnly: false,
        expires: moment().add(1, "month").toDate(),
    });

    ctx.body = { token, user: user.payload() };
};

export const loginWithGoogle = async (ctx: Context) => {
    const client = new OAuth2Client(config.google.clientId);
    const ticket = await client.verifyIdToken({
        audience: config.google.clientId,
        idToken: ctx.request.body.token
    });
    const payload = ticket.getPayload();
    if (!payload) {
        ctx.throw(422, "Could not retrieve data");
    }
    let user = await User.findOne({
        email: payload.email
    });
    let token: string;
    if (!user) {
        user = ctx.state.user;
        user.attributes.email = payload.email!;
        if (!user.attributes.name) {
            user.attributes.name = payload.name;
        }
        await user.attributes.save();
        token = user.sessionToken(true);
    } else {
        token = await user.createSession(ctx.ip, ctx.request.headers["user-agent"], true);
        user.isAuthenticated = true;
        ctx.cookies.set(config.session.key, token, {
            path: "/",
            httpOnly: false,
            expires: moment().add(1, "month").toDate(),
        });
    }
    ctx.body = { token, user: user.payload() };
};

export const logout = (ctx: Context) => {
    ctx.cookies.set(config.session.key, "", {
        expires: moment().subtract(1, "day").toDate()
    });
    ctx.body = {
        status: "ok"
    };
};
