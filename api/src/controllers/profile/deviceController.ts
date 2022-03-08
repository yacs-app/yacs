import moment from "moment";
import { Context } from "../../koa";
import { IDevice } from "../../models/User";
import { Token } from "../../modules/token/token.schema";

export const index = (ctx: Context) => {
    const devices: any[] = [];
    for (const device of ctx.state.user.devices) {
        devices.push(toDevice(device));
    }
    ctx.body = devices;
};

function toDevice(device: IDevice) {
    return {
        _id: device.id,
        ip: device.ip,
        name: device.browser ? `${device.browser.name} on ${device.os.name}` : "Unknown device"
    };
}

export const remove = async (ctx: Context) => {
    await ctx.state.user.removeDevice(ctx.params.device);
    ctx.body = { message: "Device has been removed" };
};

export const create = async (ctx: Context) => {
    const device = await ctx.state.user.addDevice("");
    const token = await Token.create({ deviceId: device._id }, moment().add(2, "hours").toDate());
    ctx.body = { device: toDevice(device), token: token.id };
};
