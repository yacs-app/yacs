import type { Socket } from "socket.io";
import { SocketListener } from "./libs/socket";
import { io } from "./server";
import _ from "lodash";
import { CallEvent, ConnectionEvent, MessageEvent, UserEvent } from "dto/events";
import { onDeleteMessage, onMessage, onMessageRead, onTyping, onUpdateMessage } from "./message/message.controller";
import { onDisconnect, onStatus, onUpdateOnlineStatus } from "./user/user.controller";
import { onAnswerCall, onDisconnectCall } from "./call/call.controller";

export default () => {
    io.on(ConnectionEvent.Connect, handleConnect);
};

const handleConnect = async (socket: Socket) => {
    const listener = new SocketListener(socket);
    socket.join(listener.user.id);
    await listener.user.online(listener.device);
    onUpdateOnlineStatus(listener.user, true);
    listener.on(ConnectionEvent.Disconnect, onDisconnect);
    listener.on(MessageEvent.CREATE, onMessage);
    listener.on(MessageEvent.UPDATE, onUpdateMessage);
    listener.on(MessageEvent.DELETE, onDeleteMessage);
    listener.on(UserEvent.STATUS, onStatus);
    listener.on(MessageEvent.TYPING, onTyping);
    listener.on(MessageEvent.READ, onMessageRead);
    listener.on(CallEvent.ANSWER, onAnswerCall);
    listener.on(CallEvent.DISCONNECT, onDisconnectCall);
};
