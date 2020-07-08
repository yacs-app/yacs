import { Context } from "../koa";
import { io } from "../server";
import User from "../models/User";
import Conversation from "../models/Conversation";
import Message from "../models/Message";
import moment from "moment";

import * as config from "../config";

export const profile = (ctx: Context) => {
    ctx.body = ctx.user;
};

export const update = async (ctx: Context) => {
    try {
        await ctx.state.user.update(ctx.request.body);
    } catch (err) {
        ctx.throw(422, err.message);
        return;
    }
    if (ctx.request.body.name) {
        const connections = await ctx.state.user.getConnectionsId();
        for (const userId of connections) {
            io.to(userId).emit("update user", { _id: ctx.state.user.id, name: ctx.request.body.name });
        }
    }
    ctx.body = {
        message: "Updated successfully"
    };
};

export const subscribeNotification = async (ctx: Context) => {
    ctx.body = await ctx.state.user.notification.subscribe(ctx.request.body.subscription);
};

export const updateNotificationSetting = async (ctx: Context) => {
    await ctx.state.user.notification.updateSetting(ctx.request.body);
    return ctx.body = {
        status: "ok",
        message: "Notification updated"
    };
};

export const connect = async (ctx: Context) => {
    const currentUser = ctx.state.user;
    const user = await User.findOne({
        username: ctx.params.user,
        _id: { $ne: currentUser._id },
        isPublic: true
    });
    if (!user) {
        ctx.throw(422, "The user is not available for now.");
        return;
    }
    let conversation = await Conversation.findOne({
        usersId: [user._id, ctx.state.user._id]
    });
    if (conversation) {
        ctx.body = { _id: conversation._id };
        return;
    }
    conversation = await Conversation.create({
        userId: ctx.state.user._id,
        usersId: [user._id, ctx.state.user._id]
    });
    const message = await Message.model.create({
        userId: ctx.state.user._id,
        conversationId: conversation._id,
        type: "info",
        text: "New connection"
    });
    conversation.messages = [new Message(message)];
    conversation.user = ctx.state.user;
    io.to(user.id).emit("conversation", conversation);
    if (!user.isConnected && user.notification.setting.accept) {
        user.notification.send({
            title: `${ctx.state.user.name}`,
            body: `Hi, let's connect`,
            data: {
                uri: `/${conversation.id}`
            }
        });
    }
    ctx.body = { _id: conversation._id };
};

export const destroy = async (ctx: Context) => {
    await ctx.state.user.destroy();
    ctx.cookies.set(config.session.key, "", {
        expires: moment().subtract(1, "day").toDate()
    });
    ctx.body = {
        status: "ok",
        message: "Account has been deleted successfully"
    };
};
