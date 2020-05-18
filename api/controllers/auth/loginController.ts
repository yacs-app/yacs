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
    const token = user.authToken();
    ctx.cookies.set(config.session.key, token, {
        expires: moment().add(1, "month").toDate(),
    });

    ctx.body = { token, user: user.payload() };
}
