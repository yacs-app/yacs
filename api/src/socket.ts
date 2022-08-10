import Debug from "debug";
import { Socket, SocketListener } from "./libs/socket";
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

export type ISocket = Socket;

const handleConnect = async (socket: ISocket) => {
    const listener = new SocketListener(socket);
    socket.join(socket.user.id);
    await socket.user.online(socket.device);
    onUpdateOnlineStatus(socket.user, true);
    socket.on(ConnectionEvent.Disconnect, () => {
        onDisconnect(socket);
    });
    listener.on(MessageEvent.CREATE, onMessage);
    listener.on(MessageEvent.UPDATE, onUpdateMessage);
    listener.on(MessageEvent.DELETE, onDeleteMessage);

    socket.on(UserEvent.STATUS, async ({ active }) => {
        if (active === socket.user.isOnline) {
            debug(`Already ${active ? "online" : "offline"} skipping`);
            return;
        }
        debug("%s from status", active);
        onOnlineStatusChanged(socket.user, socket.device, active);
    });
    listener.on(MessageEvent.TYPING, onTyping);
    listener.on(MessageEvent.READ, onMessageRead);
    listener.on(CallEvent.ANSWER, onAnswerCall);
    listener.on(CallEvent.DISCONNECT, onDisconnectCall);
};
