import Debug from "debug";

import { Socket } from "socket.io";
import User from "./modules/user/User";
import { io } from "./server";
import _ from "lodash";
import { CallEvent, ConnectionEvent, MessageEvent, UserEvent } from "dto/lib/events";
import { onDeleteMessage, onMessage, onMessageRead, onTyping, onUpdateMessage } from "./modules/message/message.controller";
import { onDisconnect, onOnlineStatusChanged, onUpdateOnlineStatus } from "./modules/user/user.controller";
import { onAnswerCall, onDisconnectCall } from "./modules/call/call.controller";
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
    onUpdateOnlineStatus(socket.user, true);
    socket.on(ConnectionEvent.Disconnect, () => {
        onDisconnect(socket);
    });

    socket.on(MessageEvent.CREATE, (message: any, ack: any) => {
        onMessage(socket, message, ack);
    });

    socket.on(MessageEvent.UPDATE, (message, ack) => {
        onUpdateMessage(socket, message, ack);
    });

    socket.on(MessageEvent.DELETE, (payload: any) => {
        onDeleteMessage(socket, payload);
    });

    socket.on(UserEvent.STATUS, async ({ active }) => {
        if (active === socket.user.isOnline) {
            debug(`Already ${active ? "online" : "offline"} skipping`);
            return;
        }
        debug("%s from status", active);
        onOnlineStatusChanged(socket.user, socket.device, active);
    });

    socket.on(MessageEvent.TYPING, (payload) => {
        onTyping(socket, payload);
    });
    socket.on(MessageEvent.READ, (payload) => {
        onMessageRead(socket, payload);
    });
    socket.on(CallEvent.ANSWER, (payload) => {
        onAnswerCall(socket, payload);
    });
    socket.on(CallEvent.DISCONNECT, (payload) => onDisconnectCall(socket, payload));
};
