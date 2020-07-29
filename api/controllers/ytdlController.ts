import { Context } from "../koa";
import ytdl from "ytdl-core";

export const info = async (ctx: Context) => {
    const data = await ytdl.getInfo(ctx.query.link);
    ctx.body = data;
};

export const download = async (ctx: Context) => {
    const downloading = ytdl(ctx.body.link, { format: ctx.body.format });
    downloading.pipe(ctx.res);
};
