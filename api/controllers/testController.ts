import { Context } from "../koa";

export default {
    index: async (ctx: Context) => {
        const user = ctx.state.user;
        const session = await user.createSession(ctx.ip, ctx.headers['user-agent'], true);
        ctx.body = user.devices;
    }
};
