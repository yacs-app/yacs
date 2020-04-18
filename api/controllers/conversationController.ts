import { Context } from "../koa";
import User, { IUser } from "../models/User";
import Conversation from "../models/Conversation";
import Message from "../models/Message";
import { io } from "../server";

export const index = async (ctx: Context) => {
    const user = ctx.state.user;
    const rawConversation = await Conversation.model.find({
        usersId: ctx.state.user._id
    }).sort("-updatedAt");
    const conversations: any = rawConversation.map(async (conversation) => {
        const out: any = conversation.toObject();
        const recipientId = conversation.usersId.find((a) => a.toString() !== user._id.toString());
        if (recipientId) {
            out.user = await User.findById(recipientId);
        }
        out.messages = await Message.model.find({conversationId: conversation._id}).sort("-createdAt").limit(1);
        delete out.users_id;
        return out;
    });
    ctx.body = { count: rawConversation.length, rows: await Promise.all(conversations) };
};

export const create = async (ctx: Context) => {
    const conversation = await Conversation.model.create({
        usersId: [ctx.state.user._id],
    });
    ctx.body = { ...conversation.toObject(), messages: [] };
};

export const join = async (ctx: Context) => {
    ctx.body = "Join";
};

export const find = async (ctx: Context) => {
    const conversation = await Conversation.model.findById(ctx.params.conversation);
    const userId = ctx.state.user._id.toString();
    if (!conversation) {
        return ctx.throw(422, {message: "Invalid conversation"});
    }
    const rawMessages = await Message.model.find({conversationId: conversation._id}).sort("-createdAt");
    const messages: any = rawMessages.map((message) => {
        if (message.userId.toString() === userId) {
            return { ...message.toObject(), isAuthor: true };
        }
        return message;
    });

    let recipientId : string | null = null;
    let authorId : string | null = null;
    conversation.usersId.forEach((uId) => {
        if (uId.toString() === userId) {
            authorId = uId.toString();
        } else {
            recipientId = uId.toString();
        }
    });
    if (!recipientId) {
        return ctx.body = { ...conversation.toObject(), messages };
    }
    if (!authorId) {
        if (conversation.usersId.length > 1) {
            return ctx.throw(422);
        }
        conversation.usersId.push(ctx.state.user._id);
        await conversation.save();
        const user = await User.findById(recipientId);
        io.to(recipientId).emit("message", await createMessage(ctx.state.user, conversation._id), ctx.state.user);
        if (!user?.isOnline && user?.notification.setting.accept) {
            user.notification.send({
                title: `${ctx.state.user.name}`,
                body: `Hi, I have accepted your request`,
                data: {
                    uri: "/" + conversation.id
                }
            });
        }
        return ctx.body = { ...conversation.toObject(), user: await User.findById(recipientId), messages };
    }
    return ctx.body = { ...conversation.toObject(), user: await User.findById(recipientId), messages };
};

const createMessage = (user: IUser, conversationId: string) => {
    return Message.model.create({
        userId: user._id,
        conversationId,
        type: "info",
        text: `Accepted`
    });
}

export const remove = async (ctx: Context) => {
    const conversation = await Conversation.findById(ctx.params.conversation);
    if (!conversation) {
        return ctx.throw(422);
    }
    await conversation.remove(ctx.state.user);
    ctx.body = {
        status: "ok",
        message: "Conversation has been removed successfully"
    }
}

export const silent = async (ctx: Context) => {
    const conversation = await Conversation.findById(ctx.params.conversation);
    if (!conversation) {
        return ctx.throw(422);
    }
    await conversation.silent(ctx.user);
    ctx.body = {
        status: "ok",
        message: "Conversation has been put on silent"
    }
}

export const updateMessage = async (ctx: Context) => {
    const message = await Message.findById(ctx.params)
    if (!message) {
        ctx.status = 422;
        ctx.body = {
            status: "fail"
        }
        return;
    }
    await message.update(ctx.request.body);
    const connectionId = await message.getConnectionId(ctx.state.user);
    if (connectionId) {
        io.to(connectionId).emit("update message", message);
    }
    ctx.body = message;
}
