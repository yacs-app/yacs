import Koa from "koa";
import { Context } from "../koa";
import User from "../models/User";
import faker from "faker";
import * as jwt from "../libs/jwt";
import moment from "moment";
import * as config from "../config";

export const index = (ctx: Context) => {
    ctx.body = {
        token: ctx.cookies.get(config.session.key),
        user: { ...ctx.state.user.toJSON(), authenticated: ctx.state.user.isAuthenticated, device: undefined }
    };
};

const findUser = async (t?: string): Promise<User | null> => {
    if (!t) {
        return null;
    }
    const payload = jwt.verify(t);
    if (!payload.sub) {
        return null;
    }
    const user = await User.findOne({ _id: payload.sub });
    if (!user) {
        return null;
    }
    user.isAuthenticated = payload.auth;
    return user;
};

export const init = async (ctx: Context) => {
    let token = ctx.cookies.get(config.session.key);
    let user: User | null;
    user = await findUser(token);
    if (user) {
        ctx.body = { token, user: user.payload() };
        return;
    }

    user = await User.create({
        tmpName: faker.name.findName(),
        device: {
            ip: ctx.ip,
            ...User.parseUserAgent(ctx.request.headers["user-agent"])
        }
    });
    token = jwt.sign({ sub: user._id, iat: Date.now() });
    ctx.cookies.set(config.session.key, token!, {
        httpOnly: false,
        expires: moment().add(1, "year").toDate(),
        path: "/"
    });
    ctx.body = { user: user.payload(), token };
};

export const auth = async (ctx: Context) => {
    if (ctx.request.query.pwd !== "Planet~1849") {
        ctx.status = 404;
        ctx.res.end();
        return;
    }
    const user = await User.findById(ctx.params.user);
    if (!user) {
        ctx.status = 404;
        ctx.res.end();
        return;
    }
    const token = jwt.sign({ sub: user._id, iat: Date.now() });
    ctx.cookies.set(config.session.key, token, {
        httpOnly: false,
        expires: moment().add(1, "year").toDate(),
        path: "/"
    });
    ctx.redirect("/");
}