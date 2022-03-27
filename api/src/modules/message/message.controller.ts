import fs from "fs";
import Debug from "debug";
import { Context } from "../../koa";
import sharp from "sharp";
import { paths } from "../../config";
import Conversation from "../conversation/conversation.model";
import Message, { MessageStatus } from "./message.model";
import { io } from "../../server";
import { CallEvent, MessageEvent } from "dto/lib/events";
import { File } from "koa-multer";
import { ISocket } from "../../socket";

function toPlainObject(data: any) {
    return JSON.parse(JSON.stringify(data));
}

const debug = Debug("app:controllers:conversation");

export const sendFile = async (ctx: Context) => {
    const user = ctx.state.user;
    const conversation = await Conversation.findOne({
        usersId: ctx.state.user._id,
        _id: ctx.params.conversation,
    });
    if (!conversation) {
        return ctx.throw(422, "Invalid conversation");
    }
    const file: File = (ctx.req as any).file;
    if (!(await isValidImage(file?.buffer))) {
        return ctx.throw(422, "Image file is not valid");
    }
    const type = file.mimetype.split("/").shift() as any;
    const message = await Message.model.create({
        userId: user._id,
        conversationId: conversation._id,
        type,
        text: "Photo",
        mime: file.mimetype,
        status: MessageStatus.SENT,
    });
    for await (const recipient of conversation.getUsers(user)) {
        io.to(recipient.id).emit(MessageEvent.CREATE, toPlainObject(message), undefined, file.buffer);
        if (!recipient.isConnected && recipient.notification.setting.message) {
            recipient.notification
                .send({
                    title: `${recipient.name}`,
                    body: message.text,
                    data: { uri: `/${message.conversationId}`, messageId: message.id },
                })
                .catch((err) => {
                    debug("Push Notification error %o", err);
                });
            debug("Notification sent to %s", recipient?.name);
        }
    }
    ctx.body = message;
};

export const removeMessages = async (ctx: Context) => {
    const currentUser = ctx.state.user;
    const conversation = await Conversation.findById(ctx.params.conversation);
    if (!conversation) {
        return ctx.throw(422, "Invalid conversation");
    }

    const messagesWithFile = await Message.model.find({
        userId: currentUser._id,
        conversationId: conversation._id,
        _id: { $in: ctx.request.body },
        type: "image",
    });

    for (const message of messagesWithFile) {
        if (!message.file) {
            continue;
        }
        try {
            await fs.promises.unlink(`${paths.public}${message.file}`);
            await fs.promises.unlink(`${paths.public}${message.thumb}`);
        } catch (err: any) {
            debug("Error %s", err.message);
            // let it go
        }
    }
    await Message.model.deleteMany({
        conversationId: conversation._id,
        userId: currentUser._id,
        _id: { $in: ctx.request.body },
    });
    const user = await conversation.getUser(ctx.state.user);
    if (user) {
        io.to(user.id).emit(MessageEvent.DELETE_ALL, {
            conversationId: conversation.id,
            messages: ctx.request.body,
        });
    }
    ctx.body = {
        status: "ok",
    };
};

const isValidImage = async (file: Buffer) => {
    if (!file) {
        return false;
    }
    try {
        const meta = await sharp(file).metadata();
        if (!meta.size) {
            return false;
        }
        if (meta.size > 1024 * 1024 * 1.5) {
            debug("File size too large");
            return false;
        }
    } catch (err) {
        return false;
    }
    return true;
};

export const call = async (ctx: Context) => {
    const currentUser = ctx.state.user;
    const conversation = await Conversation.findById(ctx.params.conversation);
    if (!conversation) {
        ctx.throw(422, "Invalid conversation");
    }
    const message = await Message.create({
        userId: currentUser._id,
        conversationId: conversation._id,
        type: "call",
        text: "Call",
        status: MessageStatus.SENT,
    });
    const user = await conversation.getUser(currentUser);
    if (!user) {
        ctx.throw(422, "Call not possible to receiver found");
    }
    io.to(user.id).emit(CallEvent.MAKE, message);
    ctx.body = message;
};

export const update = async (ctx: Context) => {
    const message = await Message.findById(ctx.params.message);
    if (!message) {
        ctx.throw(422);
    }
    const currentUser = ctx.state.user;
    const conversation = await message.getConversation();
    if (!conversation || !conversation.hasUser(currentUser)) {
        ctx.throw(422);
    }
    const user = conversation.getUserId(currentUser);
    if (!user) {
        return;
    }
    const updatedMessage = await message.update(ctx.request.body);
    if (updatedMessage) {
        io.to(user).emit(MessageEvent.UPDATE, updatedMessage);
    }
    ctx.body = { status: "ok" };
};

export async function onMessage(socket: ISocket, payload: any, ack: (message: any) => void) {
    const currentUser = socket.user;
    const conversation = await Conversation.findOne({
        _id: payload.conversationId || payload.conversation_id,
        usersId: socket.user._id,
    });
    if (!conversation) {
        return;
    }
    const message = await Message.model.create({
        ...payload,
        userId: socket.user._id,
        status: MessageStatus.SENT,
    });
    const messagePayload = message.toJSON() as any;
    if (conversation.attributes.isGroup) {
        messagePayload.user = { _id: currentUser.id, name: currentUser.name };
    }
    await conversation.addUnreads([message._id]);
    ack({ ...message.toObject(), isAuthor: true });
    for await (const user of conversation.getUsers(socket.user)) {
        io.to(user.id).emit(MessageEvent.CREATE, messagePayload);
        if (!user.isConnected && user.notification.setting.message) {
            user.notification
                .send({
                    title: `${socket.user.name}`,
                    body: message.text,
                    data: { uri: `/${message.conversationId}`, messageId: message.id },
                })
                .catch((err) => {
                    debug("Push Notification error %o", err);
                });
            debug("Notification sent to %s", user?.name);
        }
    }
}
