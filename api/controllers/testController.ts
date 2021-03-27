import { Context } from "../koa";

export default {
    index: async (ctx: Context) => {
        const user = ctx.state.user;
        ctx.body = user.devices;
    }
};
