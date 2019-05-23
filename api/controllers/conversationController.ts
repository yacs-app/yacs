import { Context } from "koa";
import User from "../models/User";
import Conversation from "../models/Conversation";
import Message from "../models/Message";
import {io} from "../server";

export const index = async (ctx: Context) => {
    const user = ctx.state.user;
    const rawConversation = await Conversation.find({
        usersId: ctx.state.user._id
    }).sort("-updatedAt");
    const conversations: any = rawConversation.map(async (conversation) => {
        const out: any = conversation.toObject();
        const recipientId = conversation.usersId.find((a) => a.toString() !== user._id);
        if (recipientId) {
            out.user = await User.findById(recipientId);
        }
        out.messages = await Message.find({conversationId: conversation._id}).sort("-createdAt").limit(1);
        delete out.users_id;
        return out;
    });
    ctx.body = { count: rawConversation.length, rows: await Promise.all(conversations) };
};

export const create = async (ctx: Context) => {
    const conversation = await Conversation.create({
        usersId: [ctx.state.user._id],
    });
    ctx.body = { ...conversation.toObject(), messages: [] };
};

export const join = async (ctx: Context) => {
    ctx.body = "Join";
};

export const find = async (ctx: Context) => {
    const conversation = await Conversation.findById(ctx.params.conversation);
    const userId = ctx.state.user._id.toString();
    if (!conversation) {
        return ctx.throw(422, {message: "Invalid conversation"});
    }
    const rawMessages = await Message.find({conversationId: conversation._id}).sort('-createdAt');
    const messages: any = rawMessages.map((message) => {
        if (message.userId.toString() === userId) {
            return { ...message.toObject(), isAuthor: true };
        }
        return message;
    });
    const recipientId = conversation.usersId.find((id) => id.toString() !== userId);
    if (recipientId) {
        return ctx.body = { ...conversation.toObject(), user: await User.findById(recipientId), messages };
    }

    const authorId = conversation.usersId[0].toString();
    if (authorId === userId) {
        return ctx.body = { ...conversation.toObject(), messages };
    }

    if (conversation.usersId.length > 1) {
        return ctx.throw(422);
    }

    io.to(authorId).emit("join", {
        conversationId: conversation._id,
        user: ctx.state.user
    });
    
    conversation.usersId.push(ctx.state.user._id);
    await conversation.save();
    return ctx.body = { ...conversation.toObject(), user: await User.findById(recipientId), messages };
};
