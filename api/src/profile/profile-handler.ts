import moment from "moment";
import type { Context } from "../koa";
import { io } from "../server";
import User from "../user/User";
import { Conversation } from "../conversation/conversation-model";
import { Message } from "../message/message-model";
import { v1 as uuid } from "uuid";
import { paths } from "../config";
import sharp from "sharp";
import { promises as fs } from "fs";

import * as config from "../config";
import { ConversationEvent, UserEvent } from "@yacs/dto/events";
import { isValidObjectId } from "mongoose";
import { createLogger } from "../libs/logger";

const logger = createLogger("profile/controller");

export function profile(ctx: Context) {
  ctx.body = ctx.user;
};

export async function update(ctx: Context) {
  try {
    await ctx.state.user.update(ctx.request.body);
    logger.info("User profile updated %s", ctx.state.user.id);
  } catch (err: any) {
    logger.error("Failed to update user profile %s: %s", ctx.state.user.id, err.message);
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

export async function subscribeNotification(ctx: Context) {
  ctx.body = await ctx.state.user.notification.subscribe(ctx.state.device, ctx.request.body.subscription);
};

export async function updateNotificationSetting(ctx: Context) {
  await ctx.state.user.notification.updateSetting(ctx.request.body);
  return (ctx.body = {
    status: "ok",
    message: "Notification updated",
  });
};

export async function connect(ctx: Context) {
  const currentUser = ctx.state.user;
  const q: any = {};
  const { params } = ctx;
  if (isValidObjectId(params.user)) {
    q._id = params.user;
  } else {
    q.username = params.user;
  }
  const user = await User.findOne({
    $and: [{ _id: { $ne: currentUser._id } }, { isPublic: true }, q],
  });
  if (!user) {
    logger.warn("User not found for connection %o", q);
    ctx.throw(422, "The person you are trying to reach is not a mood.");
  }
  let conversation = await Conversation.findOne({
    usersId: [user._id, ctx.state.user._id],
  });
  if (conversation) {
    ctx.body = conversation;
    return;
  }
  conversation = await Conversation.create({
    userId: ctx.state.user._id,
    usersId: [user._id, ctx.state.user._id],
  });
  logger.info("New conversation created %s between %s and %s", conversation.id, ctx.state.user.id, user.id);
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
  ctx.body = conversation;
};

export async function destroy(ctx: Context) {
  await removeAvatar(ctx);
  await ctx.state.user.destroy();
  logger.info("User account deleted %s", ctx.state.user.id);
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

async function isValidImage(file: Buffer) {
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
    logger.debug("Invalid image file provided");
    return false;
  }
  return true;
};

export async function removeAvatar(ctx: Context) {
  const currentUser = ctx.state.user;
  const p = currentUser.attributes.photo;
  if (p && p.large) {
    try {
      await fs.unlink(`${paths.media}/../${p.thumb}`);
      await fs.unlink(`${paths.media}/../${p.large}`);
    } catch (err) {
      logger.warn("Failed to delete avatar files %s", String(err));
    }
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
    discover: {
      enabled: true,
      updatedAt: new Date(),
    },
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
