import { Context } from "../../koa";
import User from "../../models/User";
import Conversation from "./conversation.model";
import Message, { MessageStatus } from "../message/message.model";
import { io } from "../../server";
import Debug from "debug";
import { Messages } from "dto/lib/message";
import { Conversations, Conversation as ConversationSchema } from "dto/lib/conversation";
import { toArray } from "../../libs/iterator";
import { ConversationEvent, MessageEvent } from "dto/lib/events";

const debug = Debug("app:controllers:conversation");

const acceptConversation = async (conversation: Conversation, currentUser: User) => {
    const message = await conversation.accept(currentUser);
    for await (const user of conversation.getUsers(currentUser)) {
        io.to(user.id).emit(MessageEvent.CREATE, message, currentUser);
        if (!user?.isConnected && user.notification.setting.accept) {
            user.notification.send({
                title: `${user.name}`,
                body: message.text,
                data: {
                    uri: `/${conversation.id}`,
                },
            });
        }
    }
    conversation.messages = await conversation.getMessages(currentUser);
    return conversation;
};

export const index = async (ctx: Context) => {
    const user = ctx.state.user;
    const queries: Record<string, any> = {
        usersId: ctx.state.user._id,
    };
    if (ctx.query.after) {
        queries.updatedAt = { $gt: new Date(ctx.query.after as string) };
    }
    const rawConversation = await Conversation.model.find(queries).sort("-updatedAt");
    const conversations: any[] = rawConversation.map(async (conversation) => {
        const out: any = conversation.toObject();
        if (!conversation.isGroup) {
            const recipientId = conversation.usersId.find((a) => a.toString() !== user._id.toString());
            if (recipientId) {
                out.user = await User.findById(recipientId, "name tmpName isOnline photo");
            }
        }
        const lastMessage = await Message.model.findOne({ conversationId: conversation._id }).sort("-createdAt").findOne();
        out.messages = [];
        if (lastMessage) {
            out.messages = [lastMessage];
        }
        const unreadMessages = await Message.model.find(
            {
                conversationId: conversation._id,
                type: { $nin: ["info", "call"] },
                status: { $lt: MessageStatus.SEEN },
                userId: { $ne: ctx.state.user._id },
            },
            "_id"
        );
        out.unreads = unreadMessages.map((message) => message.id);
        delete out.usersId;
        return out;
    });
    const data = toPlainObject(await Promise.all(conversations));
    const error = Conversations.verify(data);
    if (error) {
        return ctx.throw({
            message: error,
        });
    }
    const response = Conversations.encode({ data }).finish();
    ctx.body = response;
};

const toPlainObject = <T>(data: T): T => JSON.parse(JSON.stringify(data));

export const create = async (ctx: Context) => {
    const conversation = await Conversation.model.create({
        ...ctx.request.body,
        userId: ctx.state.user._id,
        usersId: [ctx.state.user._id],
    });
    ctx.body = { ...conversation.toObject(), messages: [] };
};

const buildConversationResponse = (conversation: Conversation) => ConversationSchema.encode(toPlainObject(conversation)).finish();

export const find = async (ctx: Context) => {
    const currentUser = ctx.state.user;
    const conversation = await Conversation.findById(ctx.params.conversation);
    const userId = ctx.state.user._id.toString();
    if (!conversation) {
        return ctx.throw(422, "Chat link is expired, deleted or not valid.");
    }
    await conversation.withMessages(ctx.state.user);
    if (conversation.isGroup) {
        const exists = conversation.attributes.usersId.find((id) => id.toString() === currentUser.id);
        if (!conversation.isPublic && !exists) {
            ctx.throw(422, "Chat link is expired, deleted or not valid.");
        }
        if (!exists) {
            conversation.attributes.usersId.push(currentUser._id);
            await conversation.attributes.save();
            const info = await Message.create({
                conversationId: conversation._id,
                userId: currentUser._id,
                text: `${currentUser.name} has joined`,
                type: "info",
            });
            for await (const user of conversation.getUsers()) {
                io.to(user.id).emit(MessageEvent.CREATE, info);
            }
        }
        ctx.body = ConversationSchema.encode(toPlainObject(conversation)).finish();
        return;
    }

    let recipientId: string | null = null;
    let authorId: string | null = null;
    conversation.attributes.usersId.forEach((uId) => {
        if (uId.toString() === userId) {
            authorId = uId.toString();
        } else {
            recipientId = uId.toString();
        }
    });
    if (!recipientId) {
        ctx.body = buildConversationResponse(conversation);
        return;
    }
    const user = await conversation.getUser(ctx.state.user);
    if (!user) {
        return ctx.throw(422);
    }
    conversation.user = user.payload() as any;
    if (!authorId) {
        if (conversation.attributes.usersId.length > 1) {
            return ctx.throw(422);
        }
        return (ctx.body = buildConversationResponse(await acceptConversation(conversation, ctx.state.user)));
    }
    ctx.body = buildConversationResponse(conversation);
};

export const messages = async (ctx: Context) => {
    const conversation = await Conversation.findOne({
        usersId: ctx.state.user._id,
        _id: ctx.params.conversation,
    });
    if (!conversation) {
        return ctx.throw(422, "Invalid conversation");
    }
    const queries: Record<string, any> = {};
    if (ctx.query.before) {
        queries.createdAt = { $lt: ctx.query.before };
    }
    if (ctx.query.after) {
        queries.createdAt = { $gt: ctx.query.after };
    }
    ctx.body = Messages.encode({ data: toPlainObject(await conversation.getMessages(ctx.state.user, queries)) }).finish();
};

export const remove = async (ctx: Context) => {
    const currentUser = ctx.state.user;
    const conversation = await Conversation.findOne({
        usersId: currentUser._id,
        _id: ctx.params.conversation,
    });
    if (!conversation) {
        return ctx.throw(422);
    }
    if (conversation.attributes.isGroup) {
        ctx.body = await handleLeaveGroup(currentUser, conversation);
        return;
    }
    const user = await conversation.getUser(ctx.state.user);
    await conversation.remove(ctx.state.user);
    io.to(user?.id).emit(ConversationEvent.DELETE, { _id: conversation.id });
    ctx.body = {
        status: "ok",
        message: "Conversation has been removed successfully",
    };
};

const handleLeaveGroup = async (currentUser: User, conversation: Conversation) => {
    await conversation.attributes.updateOne({
        $pull: { usersId: currentUser._id },
    });
    if (conversation.attributes.userId.toString() === currentUser.id) {
        conversation.attributes.userId = conversation.attributes.usersId[0];
        await conversation.attributes.save();
    }
    return {
        status: "ok",
    };
};

export const silent = async (ctx: Context) => {
    const conversation = await Conversation.findById(ctx.params.conversation);
    if (!conversation) {
        return ctx.throw(422);
    }
    await conversation.silent(ctx.user);
    ctx.body = {
        status: "ok",
        message: "Conversation has been put on silent",
    };
};

export const accept = async (ctx: Context) => {
    const code = ctx.request.body.code;
    if (!code) {
        return ctx.throw(422, "Invitation code is required");
    }
    if (code.toLowerCase() === "help") {
        try {
            ctx.body = await acceptHelp(ctx.state.user);
            return;
        } catch (err: any) {
            return ctx.throw(422, err.message);
        }
    }
    const conversation = await Conversation.findByCode(ctx.request.body.code);
    if (!conversation) {
        return ctx.throw(422, "Invitation code is not valid or expired");
    }
    const currentUser = ctx.state.user;
    await conversation.withMessages(currentUser);
    const user = await conversation.getUser(currentUser);
    if (!user) {
        ctx.throw(422, "You friend/stranger has been deactivated, Invitation can't be accepted");
    }
    conversation.user = user;
    ctx.body = await acceptConversation(conversation, currentUser);
};

const acceptHelp = async (user: User) => {
    const admin = await User.findOne({ username: "admin" });
    if (!admin) {
        throw new Error("We are not available at this moment, please try later.");
    }
    const active = await Conversation.model.countDocuments({
        $and: [{ usersId: admin._id }, { usersId: user._id }],
    });
    if (active) {
        throw new Error("It seems you already have active with the developer.");
    }

    const conversation = await Conversation.create({
        userId: user._id,
        usersId: [user._id],
    });

    const message = await conversation.accept(admin);
    conversation.messages = [new Message(message)];
    io.to(admin.id).emit(ConversationEvent.CREATE, { ...conversation.toJSON(), user });
    conversation.user = admin;
    return conversation;
};

export const update = async (ctx: Context) => {
    const currentUser = ctx.state.user;
    const conversation = await Conversation.findOne({
        usersId: ctx.state.user._id,
        _id: ctx.params.conversation,
    });
    if (!conversation) {
        return ctx.throw(422, "Conversation is not valid");
    }
    const body = ctx.request.body;
    if (body.code) {
        if (await Conversation.model.count({ code: body.code })) {
            ctx.throw(422, "This code can't assign, please choose another");
        }
    }
    const oldName = conversation.attributes.name;
    await conversation.update(ctx.request.body);
    if (body.name && oldName !== body.name) {
        const info = await Message.create({
            conversationId: conversation._id,
            userId: currentUser._id,
            type: "info",
            text: `${currentUser.name} has changed group name from ${oldName} to ${body.name}`,
        });
        for await (const user of conversation.getUsers(currentUser)) {
            io.to(user.id).emit(ConversationEvent.UPDATE, {
                _id: conversation.id,
                name: body.name,
            });
            io.to(user.id).emit(MessageEvent.CREATE, info);
        }
    }
    ctx.body = conversation;
};

export const connect = async (ctx: Context) => {
    const user = await User.findOne({
        isPublic: true,
        _id: { $ne: ctx.state.user._id },
        username: ctx.request.body.username,
    });
    if (!user) {
        ctx.throw(422, "Username is not valid");
        return;
    }
    const conversation = await Conversation.findOne({
        _id: ctx.params.conversation,
        usersId: ctx.state.user._id,
    });
    if (!conversation) {
        ctx.throw(422, "invalid conversation");
        return;
    }
    const message = await conversation?.accept(user);
    conversation.messages = [new Message(message)];
    conversation.user = ctx.state.user;
    io.to(user.id).emit(ConversationEvent.CREATE, conversation);
    if (!user.isConnected && user.notification.setting.accept) {
        user.notification.send({
            title: `${ctx.state.user.name}`,
            body: `Hi, I have accepted your request`,
            data: {
                uri: `/${conversation.id}`,
            },
        });
    }
    ctx.body = {
        _id: conversation._id,
        user,
        messages: [message],
    };
};

export const users = async (ctx: Context) => {
    const currentUser = ctx.state.user;
    const conversation = await Conversation.findOne({
        _id: ctx.params.conversation,
        usersId: currentUser._id,
    });

    if (!conversation) {
        ctx.throw(422, "Invalid conversation");
    }
    ctx.body = await toArray(conversation.getUsers(undefined, undefined, "name tmpName"));
};

export const addUsers = async (ctx: Context) => {
    const currentUser = ctx.state.user;
    const conversation = await Conversation.findOne({
        _id: ctx.params.conversation,
        usersId: currentUser._id,
    });
    if (!conversation) {
        ctx.throw(422, "invalid conversation");
    }
    const existingUsers = conversation.getUsers(currentUser);
    const allMessages = await conversation.getMessages();
    const allUsers = User.find({ _id: { $in: ctx.request.body } });
    const addingInfo: Message[] = [];
    for await (const user of allUsers) {
        conversation.attributes.usersId.push(user._id);
        addingInfo.push(
            new Message(
                await Message.model.create({
                    userId: currentUser._id,
                    conversationId: conversation._id,
                    type: "info",
                    text: `${currentUser.name} added ${user.name}`,
                })
            )
        );
    }
    await conversation.attributes.save();
    conversation.messages = [...addingInfo, ...allMessages];
    conversation.attributes.usersId.forEach((userId) => {
        io.to(String(userId)).emit(ConversationEvent.CREATE, conversation);
    });
    for await (const existingUser of existingUsers) {
        addingInfo.forEach((message) => {
            io.to(existingUser.id).emit(MessageEvent.CREATE, message);
        });
    }
    ctx.body = addingInfo;
};

export const removeUser = async (ctx: Context) => {
    const currentUser = ctx.state.user;
    const user = await User.findById(ctx.params.user);
    if (!user) {
        ctx.throw(422, "Invalid user");
    }
    const conversation = await Conversation.findById(ctx.params.conversation);
    if (!conversation || conversation.attributes.userId.toString() !== currentUser.id) {
        ctx.throw(422, "Invalid conversation");
    }
    await conversation.attributes.updateOne({
        $pull: { usersId: ctx.params.user },
    });

    const info = await Message.create({
        conversationId: conversation._id,
        type: "info",
        userId: currentUser._id,
        text: `${currentUser.name} removed ${user.name}`,
    });

    const allUsers = conversation.getUsers(currentUser, {}, "_id");
    for await (const member of allUsers) {
        io.to(member.id).emit(MessageEvent.CREATE, info);
    }
    ctx.body = info;
};
