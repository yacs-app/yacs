import Koa from "koa";
export const index = (ctx: Koa.Context) => {
    ctx.body = 'Welcome home'
};
