import { Context } from "../../koa";

export const index = (ctx: Context) => {
    const devices: any[] = [];
    for (const device of ctx.state.user.devices) {
        devices.push({
            _id: device.id,
            ip: device.ip,
            name: `${device.browser?.name} on ${device.os?.name}`
        });
    }
    ctx.body = devices;
};

export const remove = async (ctx: Context) => {
    await ctx.state.user.removeDevice(ctx.params.device);
    ctx.body = { message: "Device has been removed" };
};

export const create = async (ctx: Context) => {
    const device = await ctx.state.user.addDevice(ctx.ip, ctx.request.headers["user-agent"]);
    ctx.body = { device, token: ctx.state.user.createToken(device) };
};
