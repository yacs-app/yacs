import { Context } from "koa";
import User from "../models/User";
import Conversation from "../models/Conversation";
import Message from "../models/Message";

export const index = async (ctx: Context) => {
    const user = ctx.state.user;
    const rawConversation = await Conversation.find({
        users_id: ctx.state.user._id
    }).sort("-updatedAt");
    const conversations: any = rawConversation.map(async (conversation) => {
        const out: any = conversation.toObject();
        const recipientId = conversation.users_id.find((a) => a.toString() !== user._id);
        if (recipientId) {
            out.user = await User.findById(recipientId);
        }
        out.messages = await Message.find({conversation_id: conversation._id}).sort("-createdAt").limit(1);
        delete out.users_id;
        return out;
    });
    ctx.body = { count: rawConversation.length, rows: await Promise.all(conversations) };
};

export const create = async (ctx: Context) => {
    const conversation = await Conversation.create({
        users_id: [ctx.state.user._id],
    });
    ctx.body = { ...conversation.toObject(), user: {name: "Unknown User", _id: "fdsafsda"}, messages: [] };
};

export const join = async (ctx: Context) => {
    ctx.body = "Join";
};


export const find = async (ctx: Context) => {
    const conversation = await Conversation.findById(ctx.params.conversation);
    if (!conversation) {
        return ctx.throw(422);
    }

    const recipientId = conversation.users_id.find((id) => id.toString() === ctx.state.user._id.toString());
    if (recipientId) {
        if (conversation.users_id.length > 1) {
            return ctx.body = { ...conversation.toObject(), user: await User.findById(recipientId) };
        }
        return ctx.body = conversation;
    }
    
    if (conversation.users_id.length > 1) {
        return ctx.throw(422);
    }
    
    conversation.users_id.push(ctx.state.user._id);
    await conversation.save();
    return ctx.body = { ...conversation.toObject(), user: await User.findById(recipientId) };
};
