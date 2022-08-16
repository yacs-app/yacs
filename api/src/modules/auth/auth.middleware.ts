import { Context } from "koa";
import { session } from "../../config";
import * as jwt from "../../libs/jwt";
import User from "../user/User";

export const validate = async (token: string) => {
    if (!token) {
        throw new Error("Authentication token is not valid");
    }
    const payload = jwt.verify(token);
    if (!payload.sub) {
        throw new Error("Invalid payload");
    }
    const user = await User.findOne({ "devices._id": payload.sub });
    if (!user) {
        throw new Error("User not exists");
    }
    const device = user.devices.id(payload.sub);
    return { user, device };
};

export default (isOptional = false) => {
    return async (ctx: Context, next: () => Promise<void>) => {
        try {
            const data = await validate(ctx.cookies.get(session.key)!);
            ctx.state.user = data.user;
            ctx.state.device = data.device;
            await next();
        } catch (err: any) {
            if (isOptional) {
                await next();
            } else {
                ctx.throw(401, err.message);
            }
        }
    };
};
