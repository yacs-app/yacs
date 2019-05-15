import { Context } from "koa";

export default () => async (ctx: Context, next: () => void) => {
    await next();
}
