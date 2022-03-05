import moment from "moment";
import { Context } from "../../koa";
import { Token } from "../../modules/token/token.schema";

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
    const device = await ctx.state.user.addDevice("", "");
    const token = await Token.create({ deviceId: device._id }, moment().add(2, "hours").toDate());
    ctx.body = { device, token: token.id };
};
