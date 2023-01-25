import { Context } from "../../koa";
// import ytdl from "ytdl-core";

export const info = async (ctx: Context) => {
    ctx.throw(422, "Link is not valid or not found");
    // if (!ctx.query.link) {
    // }
    // try {
    //     const data = await ytdl.getInfo(ctx.query.link as string);
    //     ctx.body = {
    //         title: data.videoDetails.title,
    //         formats: data.formats
    //             .filter((format) => format.hasAudio && format.hasVideo)
    //             .map((format) => ({
    //                 url: format.url,
    //                 itag: format.itag,
    //                 container: format.container,
    //                 quality: format.quality,
    //                 qualityLabel: format.qualityLabel,
    //             }))
    //             .filter((f) => f.qualityLabel),
    //     };
    // } catch (err: any) {
    //     ctx.throw(422, err.message);
    // }
};

export const download = async (ctx: Context) => {
    ctx.throw(422, "in progress");

    // try {
    //     ctx.body = ytdl(ctx.query.link as string, { quality: ctx.query.quality });
    // } catch (err: any) {
    //     ctx.throw(422, err.message);
    // }
};
