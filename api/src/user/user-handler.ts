import { UserEvent } from "@yacs/dto/events";
import { User } from "./user-model";
import { io } from "../server";
import { createLogger } from "../libs/logger";
import timer from "./../libs/timer";
import type { SocketContext } from "../libs/socket";
import type { Context } from "./../koa";
import { isValidObjectId } from "mongoose";
import { UserSchema } from "@yacs/dto/proto/user";
import { respond } from "../libs/proto";
import { userInit } from "./user-wire";

interface StatusUpdate {
  active: boolean;
}

const logger = createLogger("user/controller");
const PRESENCE_DELAY = 1000;

export async function isPresent(userId: string) {
  const sockets = await io.in(userId).fetchSockets();
  return sockets.some((socket) => socket.data.active !== false);
}

async function broadcastPresence(currentUser: User, isOnline: boolean, lastSeen: Date | undefined, notify: boolean) {
  const users = await currentUser.getConnections();
  for await (const user of users) {
    io.to(user.id).emit(UserEvent.UPDATE, { _id: currentUser._id, lastSeen, isOnline });
    if (!user.isOnline && isOnline && notify) {
      sendOnlineNotification(currentUser, user);
    }
  }
}

async function syncPresence(user: User, notify: boolean) {
  const isOnline = await isPresent(user.id);
  const changed = await user.setOnline(isOnline);
  if (changed) {
    await broadcastPresence(user, isOnline, changed.lastSeen, notify);
  }
}

export function refreshPresence(u: User, notify = false) {
  const debounced = timer(`presence:${u.id}`).debounce((user: User, shouldNotify: boolean) => {
    syncPresence(user, shouldNotify).catch((err: Error) => {
      logger.warn("Unable to update presence %s", err.message);
    });
  }, PRESENCE_DELAY);
  debounced(u, notify);
}

async function sendOnlineNotification(author: User, user: User) {
  if (user.notification.setting.online) {
    await user.notification.send({
      title: `${author.name} is online`,
    });
  }
}

export function onDisconnect({ user }: SocketContext) {
  refreshPresence(user);
}

export function onStatus({ socket, user, data: { active } }: SocketContext<StatusUpdate>) {
  socket.data.active = active;
  refreshPresence(user);
}

export async function find(ctx: Context) {
  let q: any = {};
  const userId = ctx.params.user;
  if (isValidObjectId(userId)) {
    q._id = userId;
  } else {
    q.username = userId;
  }
  const user = await User.findOne(q, "name tmpName label lastSeen isOnline about photo");

  if (!user) {
    ctx.throw(401, "Invalid user");
  }
  respond(ctx, UserSchema, userInit(user.attributes));
  return user;
}
