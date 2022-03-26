import Debug from "debug";
import Conversation from "./models/Conversation";
import Message, { MessageStatus } from "./models/Message";
import { Socket } from "socket.io";
import User, { IDevice } from "./models/User";
import { io } from "./server";
import _ from "lodash";
import timer from "./libs/timer";
import { CallEvent, ComposerEvent, ConnectionEvent, MessageEvent, UserEvent } from "dto/lib/events";
const debug = Debug("app:socket");
export default () => {
    io.on(ConnectionEvent.Connect, handleConnect);
};

export interface ISocket extends Socket {
    user: User;
    device: User["devices"][0];
}

interface ITyping {
    conversationId: string;
    typing: boolean | string;
}

const handleConnect = async (socket: ISocket) => {
    socket.join(socket.user.id);
    await socket.user.online(socket.device);
    updateOnlineStatus(socket.user, true);
    socket.on(ConnectionEvent.Disconnect, () => {
        handleDisconnect(socket);
    });

    socket.on(MessageEvent.CREATE, (message: any, ack: any) => {
        console.log("message received", message);
        handleMessage(socket, message, ack);
    });

    socket.on(MessageEvent.UPDATE, (message, ack) => {
        handleUpdateMessage(socket, message, ack);
    });

    socket.on(MessageEvent.DELETE, (payload: any) => {
        handleDeleteMessage(socket, payload);
    });

    socket.on(UserEvent.STATUS, async ({ active }) => {
        if (active === socket.user.isOnline) {
            debug(`Already ${active ? "online" : "offline"} skipping`);
            return;
        }
        debug("%s from status", active);
        handleOnlineStatusChanged(socket.user, socket.device, active);
    });

    socket.on(ComposerEvent.TYPING, (payload: ITyping) => {
        handleTyping(socket, payload);
    });
    socket.on(CallEvent.ANSWER, (payload: IAnswerPayload) => {
        handleAnswerCall(socket, payload);
    });
    socket.on(CallEvent.DISCONNECT, (payload: ICallDisconnectPayload) => handleDisconnectCall(socket, payload));
};

const handleDeleteMessage = async (socket: ISocket, payload: any) => {
    const message = await Message.findById(payload._id);
    const conversation = await Conversation.findOne({
        _id: message!.attributes.conversationId,
        usersId: socket.user._id,
    });
    if (!conversation) {
        return;
    }
    await message!.remove();
    for await (const user of conversation.getUsers(socket.user)) {
        user.emit(MessageEvent.DELETE_ALL, {
            messages: [payload._id],
            conversationId: conversation._id,
        });
    }
};

const handleUpdateMessage = async (socket: ISocket, payload: any, ack?: any) => {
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
        updateOnlineStatus(socket.user, true, false);
    }
};

const handleMessage = async (socket: ISocket, payload: any, ack: any) => {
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
    await conversation.touch();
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
};

const handleDisconnect = async (socket: ISocket) => {
    if (!socket.user.isOnline) {
        return;
    }
    await socket.user.offline(socket.device);
    updateOnlineStatus(socket.user, false);
};

const handleOnlineStatusChanged = (u: User, ...other: [IDevice, boolean]) => {
    const debounced = timer(`active:${u.id}`).debounce(async (user: User, device: IDevice, active: boolean) => {
        debug("updating status %s", active);
        if (active) {
            await user.online(device).catch(() => {
                debug("unable to change the status");
            });
        } else {
            active = await user.offline(device);
        }
        await updateOnlineStatus(user, active, false).catch(() => {
            debug("unable to update locatiobn");
        });
    }, 1000);
    debounced(u, ...other);
};

const updateOnlineStatus = async (currentUser: User, isOnline: boolean, notify: boolean = true) => {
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

const handleTyping = async (socket: ISocket, payload: ITyping) => {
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
        io.to(userId).emit(ComposerEvent.TYPING, payload);
    }
};

interface IAnswerPayload {
    messageId: string;
}

const handleAnswerCall = async (socket: ISocket, payload: IAnswerPayload) => {
    const currentUser = socket.user;
    const message = await Message.findById(payload.messageId);
    if (!message) {
        return;
    }
    await message.update({
        status: MessageStatus.ACCEPTED,
    });

    const conversation = await message.getConversation();
    if (!conversation || !conversation.hasUser(currentUser)) {
        return;
    }
    const userId = conversation.getUserId(currentUser);
    if (!userId) {
        return;
    }
    io.to(userId).emit(CallEvent.ANSWER, { messageId: message.attributes.id, conversationId: conversation.id });
};

interface ICallDisconnectPayload {
    messageId: string;
    duration: number;
}

const handleDisconnectCall = async (socket: ISocket, payload: ICallDisconnectPayload) => {
    const currentUser = socket.user;
    const message = await Message.findById(payload.messageId);
    if (!message) {
        return;
    }
    await message.update({
        size: payload.duration,
    });
    const conversation = await message.getConversation();
    if (!conversation || !conversation.hasUser(currentUser)) {
        return;
    }
    const userId = conversation.getUserId(currentUser);
    if (!userId) {
        return;
    }
    io.to(userId).emit(CallEvent.DISCONNECT, { messageId: message.attributes.id, conversationId: conversation.id });
};
