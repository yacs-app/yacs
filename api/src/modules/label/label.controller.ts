import { toArray } from "../../libs/iterator";
import { Label } from "./label.model";
import { Context } from "../../koa";

export async function all(context: Context) {
    context.body = await toArray(Label.findAll());
}
