import fs from "fs";
import { v1 as uuid } from "uuid";
import Debug from "debug";
import { Context } from "../koa";
import sharp from "sharp";
import { paths } from "../config";
import User from "../models/User";
import Conversation from "../models/Conversation";
import Message, { MessageStatus } from "../models/Message";
import { io } from "../server";
import { CallEvent, MessageEvent } from "dto/lib/events";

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
    const file = (ctx.req as any).file;
    if (!(await isValidImage(file?.buffer))) {
        return ctx.throw(422, "Image file is not valid");
    }
    const ext = file.originalname.split(".").pop();
    const name = `${uuid()}.${ext}`;
    const type = file.mimetype.split("/").shift();
    await fs.promises.writeFile(`${paths.public}/media/${name}`, file.buffer);
    await sharp(file.buffer).resize(250, 200).toFile(`${paths.public}/media/thumb/${name}`);
    const message = await Message.model.create({
        userId: user._id,
        conversationId: conversation._id,
        type,
        text: "Photo",
        mime: file.mimetype,
        thumb: `/media/thumb/${name}`,
        file: `/media/${name}`,
        status: MessageStatus.SENT,
    });
    const recipient = await conversation.getUser(user);
    if (recipient) {
        io.to(recipient!._id).emit(MessageEvent.CREATE, message);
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
