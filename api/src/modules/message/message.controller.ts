import fs from "fs";
import Debug from "debug";
import { Context } from "../../koa";
import sharp from "sharp";
import { paths } from "../../config";
import Conversation from "../conversation/conversation.model";
import Message, { IMessage, MessageStatus } from "./message.model";
import { io } from "../../server";
import { IMessageReadPayload, MessageEvent } from "dto/lib/events";
import multer, { File } from "koa-multer";
import { ISocket } from "../../socket";
import User from "../user/user.model";
import { onUpdateOnlineStatus } from "../user/user.controller";
import { v1 as uuid } from "uuid";

function toPlainObject(data: any) {
    return JSON.parse(JSON.stringify(data));
}

const debug = Debug("app:controllers:conversation");

async function saveMedia(file: multer.File) {
    try {
        const ext = file.originalname.split(".").pop();
        const name = `${uuid()}.${ext}`;
        const type = file.mimetype.split("/").shift() as any;
        await fs.promises.writeFile(`${paths.public}/media/${name}`, file.buffer);
        await sharp(file.buffer).resize(250, 200).toFile(`${paths.public}/media/thumb/${name}`);
        return {
            type,
            file: `/media/${name}`,
            thumb: `/media/thumb/${name}`,
        };
    } catch (err) {
        console.error(err);
        return {
            type: "",
            file: "",
            thumb: "",
        };
    }
}

export const sendFile = async (ctx: Context) => {
    console.log("Getting file request", ctx.request.url);
    const user = ctx.state.user;
    const conversation = await Conversation.findOne({
        usersId: ctx.state.user._id,
        _id: ctx.params.conversation,
    });
    if (!conversation) {
        ctx.throw(422, "Invalid conversation");
    }
    const file: File = (ctx.req as any).file;
    if (!(await isValidImage(file?.buffer))) {
        ctx.throw(422, "Image file is not valid");
    }
    const media = await saveMedia(file);
    const message = await Message.model.create({
        userId: user._id,
        conversationId: conversation._id,
        text: "Photo",
        ...media,
        mime: file.mimetype,
        status: MessageStatus.SENT,
    });
    for await (const recipient of conversation.getUsers(user)) {
        io.to(recipient.id).emit(MessageEvent.CREATE, toPlainObject(message));
        sendNotification(user, recipient, message);
    }
    ctx.body = message;
};

export const removeMessages = async (ctx: Context) => {
    const currentUser = ctx.state.user;
    const conversation = await Conversation.findById(ctx.params.conversation);
    if (!conversation) {
        return ctx.throw(422, "Invalid conversation");
    }
    const messagesWithFile = Message.find({
        userId: currentUser._id,
        conversationId: conversation._id,
        _id: { $in: ctx.request.body },
        type: "image",
    });
    for await (const message of messagesWithFile) {
        try {
            await message.delete();
        } catch (err: any) {
            debug("Error %s", err.message);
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

export async function onMessage(socket: ISocket, payload: any, ack?: (message: any) => void) {
    const currentUser = socket.user;
    const conversation = await Conversation.findOne({
        _id: payload.conversationId || payload.conversation_id,
        usersId: socket.user._id,
    });
    if (!conversation) {
        throw new Error("Invalid conversation");
    }
    await currentUser.can.sendMessage(conversation);
    const message = await Message.model.create({
        ...payload,
        userId: socket.user._id,
        status: MessageStatus.SENT,
    });
    const messagePayload = message.toJSON() as any;
    if (conversation.attributes.isGroup) {
        messagePayload.user = { _id: currentUser.id, name: currentUser.name };
    }
    const selfMessage = { ...message.toObject(), isAuthor: true };
    socket.broadcast.to(socket.user.id).emit(MessageEvent.CREATE, selfMessage);
    for await (const user of conversation.getUsers(socket.user)) {
        io.to(user.id).emit(MessageEvent.CREATE, messagePayload);
        sendNotification(socket.user, user, message);
    }
    return selfMessage;
}

function sendNotification(sender: User, user: User, message: IMessage) {
    if (user.isConnected) {
        return;
    }
    if (!user.notification.setting.message) {
        return;
    }
    user.notification
        .send({
            title: `${sender.name}`,
            body: message.text,
            data: { uri: `/${message.conversationId}`, messageId: message.id },
        })
        .catch((err) => {
            debug("Push Notification error %o", err);
        });
    debug("Notification sent to %s", user?.name);
}

export const onDeleteMessage = async (socket: ISocket, payload: any) => {
    const message = await Message.findById(payload._id);
    const conversation = await Conversation.findOne({
        _id: message!.attributes.conversationId,
        usersId: socket.user._id,
    });
    if (!conversation) {
        return;
    }
    await message!.delete();
    for await (const user of conversation.getUsers(socket.user)) {
        user.emit(MessageEvent.DELETE_ALL, {
            messages: [payload._id],
            conversationId: conversation._id,
        });
    }
};

export const onUpdateMessage = async (socket: ISocket, payload: any, ack?: any) => {
    const { _id, noPersist, ...data } = payload;
    const message = await Message.findById(_id);
    if (!message) {
        if (ack) {
            ack({ _id, error: "invalid message" });
        }
        return;
    }
    const updated = noPersist ? { _id, conversationId: message.attributes.conversationId, ...data } : await message.update(data);
    if (!updated) {
        if (ack) {
            ack(updated);
        }
        return;
    }
    if (ack) {
        ack(updated);
    }

    let userId = String(message.userId);
    if (userId === socket.user.id) {
        const conversation = await message.getConversation();
        userId = conversation?.getUserId(socket.user)!;
    }
    if (userId) {
        io.to(userId).emit(MessageEvent.UPDATE, updated);
    }
    if (!socket.user.isOnline) {
        await socket.user.online(socket.device);
        onUpdateOnlineStatus(socket.user, true, false);
    }
};

export const onTyping = async (socket: ISocket, payload: any) => {
    const conversation = await Conversation.findById(payload.conversationId);
    if (!conversation) {
        return;
    }
    for (const userId of conversation?.attributes.usersId) {
        if (userId.toString() === socket.user.id) {
            continue;
        }
        if (conversation.isGroup) {
            payload.typing = payload.typing ? socket.user.name! : false;
        }
        io.to(userId).emit(MessageEvent.TYPING, payload);
    }
};

export async function onMessageRead(socket: ISocket, payload: IMessageReadPayload) {
    const conversation = await Conversation.findById(payload.conversation);
    if (!conversation) {
        return;
    }
    if (!conversation.hasUser(socket.user)) {
        return;
    }
    await Message.read(payload);
    for await (const user of conversation.getUsers(socket.user, {}, "_id")) {
        io.to(user.id).emit(MessageEvent.READ, payload);
    }
}
