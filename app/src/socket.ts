import io, { Socket } from "socket.io-client";
import { Types as ConversationTypes, type IConversation } from "./conversation/types";
import { store } from "./store";
import * as notify from "../libs/notification";
import * as refresh from "./conversation/refresh";
import * as messageAction from "./message/message.action";
import * as conversationAction from "./conversation/conversation.action";
import * as notificationAction from "./notification/notification.action";
import * as callAction from "./call/call.action";
import { ConnectionEvent, ConversationEvent, CallEvent, MessageEvent, UserEvent } from "dto/events";
import type { IMessage } from "./message/message.interface";
import { onMessage, onMessageUpdate, onRemoveMessages, onMessageRead } from "./message/message.service";
import { onConversationUpdate, onUpdateUser } from "./conversation/conversation.service";
import * as device from "./device";

const UPDATE = ConversationTypes.UPDATE;
const ADD = ConversationTypes.ADD;

declare global {
    interface Window {
        socket: Socket;
    }
}

let socket: Socket;
interface ITyping {
    conversationId: string;
    typing: boolean | string;
}

export const connect = (token: string) => {
    socket = io(`?token=${token}`);
    window.socket = socket;
    socket.on(ConnectionEvent.Connect, handleConnect);
    socket.on(ConnectionEvent.Disconnect, handleDisConnect);
    socket.on(MessageEvent.CREATE, onMessage);
    socket.on(CallEvent.MAKE, handleCall);
    socket.on(ConversationEvent.CREATE, handleConversation);
    socket.on(UserEvent.UPDATE, onUpdateUser);
    socket.on(MessageEvent.UPDATE, onMessageUpdate);
    socket.on(MessageEvent.TYPING, handleTyping);
    socket.on(MessageEvent.DELETE, onRemoveMessages);
    socket.on(ConversationEvent.DELETE, handleRemoveConversation);
    socket.on(ConversationEvent.UPDATE, onConversationUpdate);
    socket.on(CallEvent.DISCONNECT, handleCallDisconnect);
    socket.on(CallEvent.ANSWER, callAction.handleAnswer);
    socket.on(MessageEvent.READ, onMessageRead);
};

const handleCallDisconnect = () => {
    callAction.handleDisconnect();
};

const handleCall = (message: IMessage) => {
    store.dispatch(messageAction.add({ ...message, key: message._id! }));
    callAction.incoming(message);
};

const handleConversation = (payload: IConversation) => {
    store.dispatch({
        type: ADD,
        payload,
    });
    notify.send({
        title: payload.user?.name ?? "User",
        body: "New conversation",
        uri: `/${payload._id}`,
    });
};

const handleRemoveConversation = (payload: any) => {
    store.dispatch({
        type: ConversationTypes.REMOVE,
        payload,
    });
};

let isDisconnected = false;
const handleConnect = () => {
    if (isDisconnected) {
        handleReconnect();
    }
};

const handleDisConnect = () => {
    isDisconnected = true;
};

const handleReconnect = () => {
    refresh.updateConversation();
};

type Timeout = ReturnType<typeof setTimeout>;
const conversationTimers: Map<string, Timeout> = new Map();
const handleTyping = (payload: ITyping) => {
    console.log("hello world");
    store.dispatch({
        type: UPDATE,
        payload: {
            _id: payload.conversationId,
            typing: payload.typing === true ? "typing" : payload.typing ? `${payload.typing} is typing` : false,
        },
    });
    if (payload.typing) {
        if (conversationTimers.has(payload.conversationId)) {
            clearTimeout(conversationTimers.get(payload.conversationId)!);
        }
        conversationTimers.set(
            payload.conversationId,
            setTimeout(() => {
                store.dispatch({
                    type: UPDATE,
                    payload: {
                        _id: payload.conversationId,
                        typing: false,
                    },
                });
            }, conversationAction.typingTimeout * 1000),
        );
    }
};

window.addEventListener("visibilitychange", () => {
    if (device.isVisible()) {
        handleWakeUp();
    }
});

const handleWakeUp = () => {
    const state = store.getState();
    if (!state.conversation?.active) {
        return;
    }
    const conversation = state.conversation.data.find((a) => a._id === state.conversation.active);
    if (!conversation) {
        return;
    }
    store.dispatch(notificationAction.clearByRef(conversation._id) as any);
    store.dispatch(messageAction.updateSeen(conversation) as any);
};

export function getSocket() {
    return socket;
}
