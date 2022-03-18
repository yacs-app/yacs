import { Context } from "../../koa";
import User from "../user/user.model";

export async function getLabels(ctx: Context) {
    ctx.body = await User.model.distinct("label");
}
