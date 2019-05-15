import Koa, { Context } from "koa";
import User, { IUser } from "../models/User";
import faker from "faker";
import * as jwt from "../libs/jwt";
import moment = require("moment");

const sessionKey = "YACSSESSION";
export const index = (ctx: Koa.Context) => {
    ctx.body = ctx.state.user;
};


const findUser = async (t ?: string): Promise<IUser | null> => {
    if (!t) {
        return null;
    }
    const paylaod = jwt.verify(t);
    if (!paylaod.sub) {
        return null;
    }
    const user = await User.findOne({_id: paylaod.sub});
    return user;
};

export const init = async (ctx: Context) => {
    let token = ctx.cookies.get(sessionKey);
    let user: IUser | null;
    user = await findUser(token);
    if (user) {
        ctx.body = { token, user };
        return;
    }
    user = await User.create({
        name: faker.name.findName()
    });
    token = jwt.sign({sub: user._id, iat: Date.now()});
    ctx.cookies.set(sessionKey, token, {
        expires: moment().add(1, "year").toDate(),
        path: "/"
    });
    ctx.body = { user, token };
};
