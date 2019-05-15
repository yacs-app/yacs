import { Context } from "koa";
import * as jwt from "../libs/jwt";
import User from "../models/User";

export default () => async (ctx: Context, next: () => void) => {
    const token = ctx.cookies.get("YACSSESSION");
    if (!token) {
        return ctx.throw(422, {message: "Not authorized"});
    }
    const paylaod = jwt.verify(token);
    if (!paylaod.sub) {
        return ctx.throw(422);
    }
    const user = await User.findOne({_id: paylaod.sub});
    ctx.state.user = user;
    await next();
};
