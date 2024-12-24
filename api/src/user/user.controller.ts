import { UserEvent } from "dto/events";
import { User } from "./user.model";
import { io } from "../server";
import type { IDevice } from "./device.schema";
import Debug from "debug";
import timer from "./../libs/timer";
import type { SocketContext } from "../libs/socket";
import type { Context } from "./../koa";
import { isValidObjectId } from "mongoose";

const debug = Debug("app:user/controller");
export const onUpdateOnlineStatus = async (currentUser: User, isOnline: boolean, notify: boolean = true) => {
    const users = await currentUser.getConnections();
    for await (const user of users) {
        io.to(user.id).emit(UserEvent.UPDATE, { _id: currentUser._id, lastSeen: user.lastSeen, isOnline });
        if (!user.isOnline && isOnline && notify) {
            sendOnlineNotification(currentUser, user);
        }
    }
};

const sendOnlineNotification = async (author: User, user: User) => {
    if (user.notification.setting.online) {
        await user.notification.send({
            title: `${author.name} is online`,
        });
    }
};

export const onDisconnect = async (socket: SocketContext) => {
    if (!socket.user.isOnline) {
        return;
    }
    await socket.user.offline(socket.device);
    onUpdateOnlineStatus(socket.user, false);
};

export const onOnlineStatusChanged = (u: User, ...other: [IDevice, boolean]) => {
    const debounced = timer(`active:${u.id}`).debounce(async (user: User, device: IDevice, active: boolean) => {
        debug("updating status %s", active);
        if (active) {
            await user.online(device).catch(() => {
                debug("unable to change the status");
            });
        } else {
            active = await user.offline(device);
        }
        await onUpdateOnlineStatus(user, active, false).catch(() => {
            debug("Unable to update status");
        });
    }, 1000);
    debounced(u, ...other);
};

export function onStatus({ user, device, data: { active } }: SocketContext<{ active: boolean }>) {
    if (active === user.isOnline) {
        debug(`Already ${active ? "online" : "offline"} skipping`);
        return;
    }
    debug("%s from status", active);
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
        ctx.throw("Invalid user", 401);
    }
    ctx.body = user;
    return user;
}
