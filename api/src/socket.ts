import Debug from "debug";
import { Socket } from "socket.io";
import { SocketListener } from "./libs/socket";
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

const handleConnect = async (socket: Socket) => {
    const listener = new SocketListener(socket);
    socket.join(listener.user.id);
    await listener.user.online(listener.device);
    onUpdateOnlineStatus(listener.user, true);
    listener.on(ConnectionEvent.Disconnect, onDisconnect);
    listener.on(MessageEvent.CREATE, onMessage);
    listener.on(MessageEvent.UPDATE, onUpdateMessage);
    listener.on(MessageEvent.DELETE, onDeleteMessage);
    socket.on(UserEvent.STATUS, async ({ active }: any) => {
        if (active === listener.user.isOnline) {
            debug(`Already ${active ? "online" : "offline"} skipping`);
            return;
        }
        debug("%s from status", active);
        onOnlineStatusChanged(listener.user, listener.device, active);
    });
    listener.on(MessageEvent.TYPING, onTyping);
    listener.on(MessageEvent.READ, onMessageRead);
    listener.on(CallEvent.ANSWER, onAnswerCall);
    listener.on(CallEvent.DISCONNECT, onDisconnectCall);
};
