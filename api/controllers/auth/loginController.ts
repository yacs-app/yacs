import type { Context } from "koa";
import bcrypt from "bcrypt";
import User from "../../models/User";
import * as config from "../../config";
import moment from "moment";

export const login = async (ctx: Context) => {
    const { id, password } = ctx.request.body;
    const user = await User.findById(id);
    if (!user) {
        ctx.throw(422, "Login is not possible");
    }
    if (!bcrypt.compare(password, user.attributes.password!)) {
        ctx.throw(422, "Login is not possible");
    }
    const token = user.authToken(true);
    user.isAuthenticated = true;
    ctx.cookies.set(config.session.key, token, {
        path: "/",
        httpOnly: false,
        expires: moment().add(1, "month").toDate(),
    });

    ctx.body = { token, user: user.payload() };
};

export const setPassword = async (ctx: Context) => {
    const user = ctx.state.user;
    await user.update({ password: ctx.request.body.password });
    
    ctx.cookies.set(config.session.key, user.authToken(true), {
        path: "/",
        expires: moment().add(1, "month").toDate(),
    });

    ctx.body = {
        status: "ok",
        message: "password has been updated"
    };
};

export const loginWithToken = (ctx: Context) => {
    ctx.cookies.set(config.session.key, ctx.request.body.token, {
        path: "/",
        expires: moment().add(1, "year").toDate(),
    });
    ctx.body = {
        status: "ok"
    }
}
export const logout = (ctx: Context) => {
    ctx.cookies.set(config.session.key, "", {
        expires: moment().subtract(1, "day").toDate()
    });
    ctx.body = {
        status: "ok"
    };
}
