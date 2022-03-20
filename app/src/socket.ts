/* eslint-disable no-nested-ternary,import/no-mutable-exports */
import io from "socket.io-client";
import { IMessage, MessageStatus, UPDATE, Types as ConversationTypes, IConversation, ADD } from "./conversation/types";
import store, { AppState } from "./store";
import { IUser } from "./user/types";
import * as notify from "../libs/notification";
import * as device from "./device";
import * as refresh from "./conversation/refresh";

import tonePath from "./message/assets/chat-sound.mp3";

import * as messageAction from "./message/message.action";
import * as conversationAction from "./conversation/conversation.action";
import * as notificationAction from "./notification/notification.action";
import * as callAction from "./call/call.action";

import { ConnectionEvent, CallEvent, MessageEvent, UserEvent } from "dto/lib/events";
import { ConversationEvent } from "dto/lib/events/conversation-event";
import { ComposerEvent } from "dto/lib/events/composer-event";

const tone = new Audio(tonePath);

export let socket: SocketIOClient.Socket;

interface ITyping {
    conversationId: string;
    typing: boolean | string;
}

export const connect = (token: string) => {
    socket = io(`?token=${token}`);
    (window as any).socket = socket;
    socket.on(ConnectionEvent.Connect, handleConnect);
    socket.on(ConnectionEvent.Disconnect, handleDisConnect);
    socket.on(MessageEvent.CREATE, handleMessage);
    socket.on(CallEvent.MAKE, handleCall);
    socket.on(ConversationEvent.CREATE, handleConversation);
    socket.on(UserEvent.UPDATE, handleUpdateUser);
    socket.on(MessageEvent.UPDATE, handleUpdateMessage);
    socket.on(ComposerEvent.TYPING, handleTyping);
    socket.on(MessageEvent.DELETE, handleRemoveMessages);
    socket.on(ConversationEvent.DELETE, handleRemoveConversation);
    socket.on(ConversationEvent.UPDATE, handleUpdateConversation);
    socket.on(CallEvent.DISCONNECT, handleCallDisconnect);
    socket.on(CallEvent.ANSWER, callAction.handleAnswer);
};

const handleCallDisconnect = (payload: any) => {
    callAction.handleDisconnect(payload);
};

const handleCall = (message: IMessage) => {
    store.dispatch(conversationAction.addMessage({ ...message, key: message._id! }));
    callAction.incoming(message);
};

const handleUpdateConversation = (payload: Partial<IConversation>) => {
    store.dispatch({
        type: UPDATE,
        payload,
    });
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

const handleRemoveMessages = (data: any) => {
    store.dispatch({
        type: ConversationTypes.REMOVE_MESSAGES,
        conversationId: data.conversationId,
        payload: data.messages,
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

const handleUpdateMessage = (message: IMessage) => {
    store.dispatch(conversationAction.updateMessage(message));
};

const handleMessage = (message: IMessage, user?: IUser) => {
    const state = store.getState();
    store.dispatch(conversationAction.addMessage({ ...message, key: message._id! }));
    store.dispatch(conversationAction.update({ _id: message.conversationId, typing: false }));
    if (user) {
        store.dispatch(conversationAction.update({ _id: message.conversationId, user }));
    }
    handleNotification(message, state);
    messageAction.scrollToBottom();
};

const handleNotification = (message: IMessage, state: AppState) => {
    const setting = state.auth.user?.notificationSetting;
    const isActive = state.conversation.active === message.conversationId;
    if (isActive && device.isVisible()) {
        tone.play();
        socket.emit("update message", { _id: message._id, status: MessageStatus.SEEN });
        return;
    }
    socket.emit(MessageEvent.UPDATE, { _id: message._id, status: MessageStatus.DELIVERED });
    const conversation = state.conversation.data.find((c) => c._id === message.conversationId);
    const notifyPayload = notificationAction.add({
        ref: message.conversationId,
        title: conversation?.user?.name ?? "User",
        body: message.text,
        uri: `/${message.conversationId}`,
    });

    store.dispatch(notifyPayload);

    if (!device.isVisible() && setting?.accept && message.type === "info") {
        notify.send({
            title: conversation?.user?.name ?? "User",
            body: message.text,
            uri: `/${conversation?.user}`,
        });
        return;
    }
    if (!device.isVisible() && setting?.message) {
        notify.send({
            title: conversation?.user?.name ?? "User",
            body: message.text,
            uri: `/${message.conversationId}`,
        });
    }
};

const handleUpdateUser = (payload: Partial<IUser>) => {
    store.dispatch(conversationAction.updateUser(payload));
};

type Timeout = ReturnType<typeof setTimeout>;
const conversationTimers: Map<string, Timeout> = new Map();
const handleTyping = (payload: ITyping) => {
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
            }, conversationAction.typingTimeout * 1000)
        );
    }
};

window.addEventListener("visibilitychange", () => {
    socket.emit("user status", { active: document.visibilityState === "visible" });
    if (device.isVisible()) {
        handleWakeUp();
    }
});

const handleWakeUp = () => {
    const state = store.getState();
    if (!state.conversation.active) {
        return;
    }
    const conversation = state.conversation.data.find((a) => a._id === state.conversation.active);
    if (!conversation) {
        return;
    }

    store.dispatch(notificationAction.clearByRef(conversation._id) as any);
    store.dispatch(conversationAction.updateSeen(conversation) as any);
};
