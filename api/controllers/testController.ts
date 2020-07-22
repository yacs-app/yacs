import { Context } from "../koa";

export default {
    index: async (ctx: Context) => {
        ctx.body = ["hello"];
    }
};
