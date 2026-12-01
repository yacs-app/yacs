import { subDays } from "date-fns";
import type { Context } from "../koa";
import { io } from "../server";
import User from "../user/User";
import { Conversation } from "../conversation/conversation-model";
import { Message } from "../message/message-model";
import { imageFormat, removeMedia, saveImage } from "../libs/media";

import * as config from "../config";
import { ConversationEvent, UserEvent } from "@yacs/dto/events";
import { isValidObjectId } from "mongoose";
import type { IUserProps } from "../user/user-schema";
import type { IGeoLocation } from "../user/location-schema";
import { createLogger } from "../libs/logger";
import { limits } from "@yacs/dto/limits";
import { ProfileSchema } from "@yacs/dto/proto/profile";
import { PhotoSchema } from "@yacs/dto/proto/user";
import { respond } from "../libs/proto";
import { ConversationSchema } from "@yacs/dto/proto/conversation";
import { toConversationInit } from "../conversation/conversation-wire";
import { photoInit, profileInit } from "../user/user-wire";

const logger = createLogger("profile/controller");

export function profile(ctx: Context) {
  respond(ctx, ProfileSchema, profileInit(ctx.state.user.payload()));
}

const USERNAME = /^[a-z0-9_.]{3,30}$/i;

interface ProfileUpdateBody {
  name?: unknown;
  about?: unknown;
  label?: unknown;
  username?: unknown;
  isPublic?: unknown;
  "discover.enabled"?: unknown;
  isInstalled?: unknown;
}

interface LocationBody {
  lat?: unknown;
  lng?: unknown;
}

type ProfileChanges = Partial<Pick<IUserProps, "name" | "about" | "label" | "username" | "isPublic" | "discover">>;

function toProfileChanges(body: ProfileUpdateBody, user: User): ProfileChanges {
  const changes: ProfileChanges = {};
  if (typeof body.name === "string" && body.name.trim()) {
    changes.name = body.name.trim().slice(0, limits.nameLength);
  }
  if (typeof body.about === "string") {
    changes.about = body.about.slice(0, limits.aboutLength);
  }
  if (Array.isArray(body.label)) {
    changes.label = [
      ...new Set(
        body.label
          .filter((label): label is string => typeof label === "string" && Boolean(label.trim()))
          .map((label) => label.trim().slice(0, limits.labelLength)),
      ),
    ].slice(0, limits.labelCount);
  }
  if (typeof body.username === "string") {
    const username = body.username.trim();
    if (!USERNAME.test(username) || isValidObjectId(username)) {
      throw new Error("Username must be 3-30 letters, numbers, _ or .");
    }
    changes.username = username;
  }
  if (typeof body.isPublic === "boolean") {
    changes.isPublic = body.isPublic;
  }
  if (body["discover.enabled"] === false) {
    changes.discover = { enabled: false, updatedAt: user.attributes.discover?.updatedAt ?? new Date() };
  }
  return changes;
}

function toLocation({ lat, lng }: LocationBody): IGeoLocation | undefined {
  if (typeof lat !== "number" || typeof lng !== "number" || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return undefined;
  }
  return { type: "Point", coordinates: [lng, lat] };
}

export async function update(ctx: Context) {
  const body: ProfileUpdateBody = ctx.request.body ?? {};
  let changes: ProfileChanges;
  try {
    changes = toProfileChanges(body, ctx.state.user);
    await ctx.state.user.update(changes);
    if (body.isInstalled === true) {
      ctx.state.device.isInstalled = true;
      await ctx.state.user.save();
    }
    logger.info("User profile updated %s", ctx.state.user.id);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("Failed to update user profile %s: %s", ctx.state.user.id, message);
    return ctx.throw(422, message);
  }
  if (changes.name) {
    for await (const userId of ctx.state.user.getConnectionsId()) {
      io.to(String(userId)).emit(UserEvent.UPDATE, { _id: ctx.state.user.id, name: changes.name });
    }
  }
  ctx.body = {
    message: "Updated successfully",
  };
}

export async function subscribeNotification(ctx: Context) {
  ctx.body = await ctx.state.user.notification.subscribe(ctx.state.device, ctx.request.body.subscription);
}

export async function updateNotificationSetting(ctx: Context) {
  await ctx.state.user.notification.updateSetting(ctx.request.body);
  return (ctx.body = {
    status: "ok",
    message: "Notification updated",
  });
}

export async function connect(ctx: Context) {
  const user = await User.findConnectable(ctx.state.user, ctx.params.user);
  if (!user) {
    logger.warn("User not found for connection %s", ctx.params.user);
    ctx.throw(422, "The person you are trying to reach is not a mood.");
  }
  let conversation = await Conversation.findDirect(user._id, ctx.state.user._id);
  if (conversation) {
    await conversation.withMessages(ctx.state.user);
    conversation.user = user;
    respond(ctx, ConversationSchema, toConversationInit(conversation));
    return;
  }
  conversation = await Conversation.create({
    userId: ctx.state.user._id,
    usersId: [user._id, ctx.state.user._id],
  });
  logger.info("New conversation created %s between %s and %s", conversation.id, ctx.state.user.id, user.id);
  const message = await Message.create({
    userId: ctx.state.user._id,
    conversationId: conversation._id,
    type: "info",
    text: "New connection",
  });
  conversation.messages = [message];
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
  // The emit above shows the requester to the target; the requester sees the target.
  conversation.user = user;
  respond(ctx, ConversationSchema, toConversationInit(conversation));
}

export async function destroy(ctx: Context) {
  await removeAvatar(ctx);
  await ctx.state.user.destroy();
  logger.info("User account deleted %s", ctx.state.user.id);
  ctx.cookies.set(config.session.key, "", {
    expires: subDays(new Date(), 1),
  });
  ctx.body = {
    status: "ok",
    message: "Account has been deleted successfully",
  };
}

export async function updateAvatar(ctx: Context): Promise<void> {
  const buffer = ctx.request.file?.buffer;
  const format = await imageFormat(buffer);
  if (!buffer || !format) {
    return ctx.throw(422, "Image file is not valid");
  }
  const previousThumb = ctx.state.user.attributes.photo?.thumb;
  const previousLarge = ctx.state.user.attributes.photo?.large;
  const { file, thumb } = await saveImage(buffer, format, { width: 100 });
  ctx.state.user.attributes.photo = { thumb, large: file };
  await ctx.state.user.save();
  await removeMedia(previousThumb, previousLarge);
  respond(ctx, PhotoSchema, photoInit(ctx.state.user.attributes.photo));
}

export async function removeAvatar(ctx: Context) {
  const currentUser = ctx.state.user;
  const photo = currentUser.attributes.photo;
  await removeMedia(photo?.thumb, photo?.large);
  currentUser.attributes.photo = undefined;
  await currentUser.save();
  return (ctx.body = {
    status: "ok",
    message: "Photo has been removed",
  });
}

export async function updateLocation(ctx: Context) {
  const location = toLocation(ctx.request.body ?? {});
  if (!location) {
    return ctx.throw(422, "Invalid location");
  }
  await ctx.state.user.update({ location });
  ctx.body = { message: "Location has been updated", location: ctx.state.user.location };
}

export async function updateSearchable(ctx: Context) {
  const location = toLocation(ctx.request.body ?? {});
  if (!location) {
    return ctx.throw(422, "Invalid location");
  }
  await ctx.state.user.update({
    discover: {
      enabled: true,
      updatedAt: new Date(),
    },
    location,
  });
  ctx.body = {
    message: "Searchable has been updated",
  };
}

export async function getLabels(ctx: Context) {
  ctx.body = await User.labels();
}
