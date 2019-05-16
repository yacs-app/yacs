import { Context } from "koa";
import User from "../models/User";

export const index = async (ctx: Context) => {
    ctx.body = await User.find();
};
