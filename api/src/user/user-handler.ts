import { UserEvent } from "@yacs/dto/events";
import { User } from "./user-model";
import { io } from "../server";
import type { IDevice } from "./device-schema";
import { createLogger } from "../libs/logger";
import timer from "./../libs/timer";
import type { SocketContext } from "../libs/socket";
import type { Context } from "./../koa";
import { isValidObjectId } from "mongoose";

interface StatusUpdate {
  active: boolean;
}

const logger = createLogger("user/controller");
export async function onUpdateOnlineStatus(currentUser: User, isOnline: boolean, notify: boolean = true) {
  const users = await currentUser.getConnections();
  for await (const user of users) {
    io.to(user.id).emit(UserEvent.UPDATE, { _id: currentUser._id, lastSeen: user.lastSeen, isOnline });
    if (!user.isOnline && isOnline && notify) {
      sendOnlineNotification(currentUser, user);
    }
  }
}

async function sendOnlineNotification(author: User, user: User) {
  if (user.notification.setting.online) {
    await user.notification.send({
      title: `${author.name} is online`,
    });
  }
}

export async function onDisconnect(socket: SocketContext) {
  if (!socket.user.isOnline) {
    return;
  }
  await socket.user.offline(socket.device);
  onUpdateOnlineStatus(socket.user, false);
}

export function onOnlineStatusChanged(u: User, ...other: [IDevice, boolean]) {
  const debounced = timer(`active:${u.id}`).debounce(async (user: User, device: IDevice, active: boolean) => {
    logger.debug("Updating user status %s", active);
    if (active) {
      await user.online(device).catch(() => {
        logger.warn("Unable to change the status");
      });
    } else {
      active = await user.offline(device);
    }
    await onUpdateOnlineStatus(user, active, false).catch(() => {
      logger.warn("Unable to update status");
    });
  }, 1000);
  debounced(u, ...other);
}

export function onStatus({ user, device, data: { active } }: SocketContext<StatusUpdate>) {
  if (active === user.isOnline) {
    logger.debug("Already %s skipping", active ? "online" : "offline");
    return;
  }
  logger.debug("%s from status", active);
  onOnlineStatusChanged(user, device, active);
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
  ctx.body = user;
  return user;
}
