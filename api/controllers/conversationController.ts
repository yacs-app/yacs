import { Context } from "koa";
import User from "../models/User";
import Conversation from "../models/Conversation";

export const index = async (ctx: Context) => {
    ctx.body = await User.find();
};

export const create = async (ctx: Context) => {
    const conversation = await Conversation.create({
        users_id: [ctx.state.user._id],
    });
    ctx.body = { ...conversation.toObject(), user: {name: "Unknown User",_id: "fdsafsda"}, messages: [] };
};

export const join = async (ctx: Context) => {
    ctx.body = 'Join';
};