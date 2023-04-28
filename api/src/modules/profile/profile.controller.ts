import { Context } from "../../koa";
import { io } from "../../server";
import User from "../user/User";
import Conversation from "../conversation/conversation.model";
import Message from "../message/message.model";
import moment from "moment";
import { v1 as uuid } from "uuid";
import { paths } from "../../config";
import sharp from "sharp";
import { promises as fs } from "fs";

import * as config from "../../config";
import { ConversationEvent, UserEvent } from "dto/lib/events";
import { isValidObjectId } from "mongoose";

export const profile = (ctx: Context) => {
    ctx.body = ctx.user;
};

export const update = async (ctx: Context) => {
    try {
        await ctx.state.user.update(ctx.request.body);
    } catch (err: any) {
        ctx.throw(422, err.message);
    }
    if (ctx.request.body.name) {
        for await (const userId of ctx.state.user.getConnectionsId()) {
            io.to(String(userId)).emit(UserEvent.UPDATE, { _id: ctx.state.user.id, name: ctx.request.body.name });
        }
    }
    ctx.body = {
        message: "Updated successfully",
    };
};

export const subscribeNotification = async (ctx: Context) => {
    ctx.body = await ctx.state.user.notification.subscribe(ctx.state.device, ctx.request.body.subscription);
};

export const updateNotificationSetting = async (ctx: Context) => {
    await ctx.state.user.notification.updateSetting(ctx.request.body);
    return (ctx.body = {
        status: "ok",
        message: "Notification updated",
    });
};

export const connect = async (ctx: Context) => {
    const currentUser = ctx.state.user;
    const q: any = {};
    const {params} = ctx;
    if (isValidObjectId(params.user)) {
        q._id = params.user;
    } else {
        q.username = params.user;
    }
    const user = await User.findOne({
        $and: [
            { _id: { $ne: currentUser._id } },
            { isPublic: true },
            q
        ]
    });
    if (!user) {
        ctx.throw(422, 'The person you are trying to reach is not a mood.');
    }
    let conversation = await Conversation.findOne({
        usersId: [user._id, ctx.state.user._id],
    });
    if (conversation) {
        ctx.body = { _id: conversation._id };
        return;
    }
    conversation = await Conversation.create({
        userId: ctx.state.user._id,
        usersId: [user._id, ctx.state.user._id],
    });
    const message = await Message.model.create({
        userId: ctx.state.user._id,
        conversationId: conversation._id,
        type: "info",
        text: "New connection",
    });
    conversation.messages = [new Message(message)];
    conversation.user = ctx.state.user;
    io.to(user.id).emit(ConversationEvent.CREATE, conversation);
    if (!user.isConnected && user.notification.setting.accept) {
        user.notification.send({
            title: `${ctx.state.user.name}`,
            body: `Hi, let's connect`,
            data: {
                uri: `/${conversation.id}`,
            },
        });
    }
    ctx.body = { _id: conversation._id };
};

export const destroy = async (ctx: Context) => {
    await removeAvatar(ctx);
    await ctx.state.user.destroy();
    ctx.cookies.set(config.session.key, "", {
        expires: moment().subtract(1, "day").toDate(),
    });
    ctx.body = {
        status: "ok",
        message: "Account has been deleted successfully",
    };
};

export const updateAvatar = async (ctx: Context): Promise<void> => {
    const file = (ctx.req as any).file;
    if (!(await isValidImage(file?.buffer))) {
        return ctx.throw(422, "Image file is not valid");
    }
    const ext = file.originalname.split(".").pop();
    const name = `${uuid()}.${ext}`;
    await fs.writeFile(`${paths.media}/${name}`, file.buffer);
    await sharp(file.buffer).resize(100).toFile(`${paths.media}/thumb/${name}`);
    ctx.state.user.attributes.photo = {
        thumb: `/media/thumb/${name}`,
        large: `/media/${name}`,
    };
    await ctx.state.user.save();
    ctx.body = ctx.state.user.attributes.photo;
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
            return false;
        }
    } catch (err) {
        return false;
    }
    return true;
};

export const removeAvatar = async (ctx: Context) => {
    const currentUser = ctx.state.user;
    const p = currentUser.attributes.photo;
    if (p && p.large) {
        await fs.unlink(`${paths.media}/../${p.thumb}`);
        await fs.unlink(`${paths.media}/../${p.large}`);
    }
    currentUser.attributes.photo = undefined;
    await currentUser.save();
    return (ctx.body = {
        status: "ok",
        message: "Photo has been removed",
    });
};

export async function updateLocation(ctx: Context) {
    await ctx.state.user.update({
        location: {
            type: "Point",
            coordinates: [ctx.request.body.lng, ctx.request.body.lat],
        },
    });
    ctx.body = { message: "Location has been updated", location: ctx.state.user.location };
}

export async function updateSearchable(ctx: Context) {
    const body = ctx.request.body;
    await ctx.state.user.update({
        allowDiscover: true,
        location: {
            type: "Point",
            coordinates: [body.lng, body.lat],
        },
    });
    ctx.body = {
        message: "Searchable has been updated",
    };
}

export async function getLabels(ctx: Context) {
    ctx.body = await User.model.distinct("label");
}
