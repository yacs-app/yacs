import io from "socket.io-client";
import { IMessage, MessageStatus, UPDATE, Types as ConversationTypes, IConversation, ADD} from "./store/conversation/types";
import store, { AppState } from "./store";
import { IUser } from "./store/user/types";
import * as notify from "./libs/notification";
import * as device from "./device";

import tonePath from "./assets/chat-sound.mp3";

import * as messageAction from "./store/message/action";
import * as conversationAction from "./store/conversation/action";
import * as notificationAction from "./store/notification/action";

const tone = new Audio(tonePath);

export let socket: SocketIOClient.Socket;

interface ITyping {
    conversationId: string;
    status: boolean;
}

export const connect = (token: string) => {
    socket = io(`?token=${token}`);
    socket.on("connect", handleConnect);
    socket.on("message", handleMessage);
    socket.on("conversation", handleConversation);
    socket.on("update user", handleUpdateUser);
    socket.on("update message", handleUpdateMessage);
    socket.on("typing", handleTyping);
    socket.on("remove messages", handleRemoveMessages);
    socket.on("remove conversation", handleRemoveConversation);
};

const handleConversation = (payload: IConversation) => {
    store.dispatch({
        type: ADD,
        payload
    });
    notify.send({
        title: payload.user?.name ?? "User",
        body: "New conversation",
        uri: `/${payload._id}`
    });
}

const handleRemoveConversation = (payload: any) => {
    store.dispatch({
        type: ConversationTypes.REMOVE,
        payload
    });
}

const handleRemoveMessages = (data: any) => {
    store.dispatch({
        type: ConversationTypes.REMOVE_MESSAGES,
        conversationId: data.conversationId,
        payload: data.messages
    });
}

const handleConnect = () => {
    // pass
};

const handleUpdateMessage = (message: IMessage) => {
    if (message.status === MessageStatus.ACCEPTED) {
        return store.dispatch(messageAction.handleFileAccept(message) as any);
    }
    if (message.status === MessageStatus.COMPLETED) {
        return store.dispatch(messageAction.handleFileTransferCompleted(message) as any);
    }
    store.dispatch(conversationAction.updateMessage(message));
}

const handleMessage = (message: IMessage, user?: IUser) => {
    const state = store.getState();
    store.dispatch(conversationAction.addMessage({ key: message._id, ...message }));
    store.dispatch(conversationAction.update({ _id: message.conversationId, isTyping: false }))
    if (user) {
        store.dispatch(conversationAction.update({ _id: message.conversationId, user }))
    }
    handleNotification(message, state);
};

const handleNotification = (message: IMessage, state: AppState) => {
    const setting = state.auth.user?.notificationSetting;
    const isActive = state.conversation.active === message.conversationId;
    if (isActive && device.isVisible()) {
        tone.play();
        socket.emit("update message", { _id: message._id, status: MessageStatus.SEEN });
        return;
    }
    socket.emit("update message", {_id: message._id, status: MessageStatus.DELIVERED});
    const conversation = state.conversation.data.find(c => c._id === message.conversationId);
    const notifyPayload = notificationAction.add({
        ref: message.conversationId,
        title: conversation?.user?.name ?? "User",
        body: message.text,
        uri: `/${message.conversationId}`
    });
    
    store.dispatch(notifyPayload);
    store.dispatch({
        type: UPDATE,
        payload: {  _id: conversation?._id!, unreads: [ ...conversation?.unreads!, message._id! ]}
    });
    
    if (!device.isVisible() && setting?.accept && message.type === "info") {
        notify.send({
            title: conversation?.user?.name ?? "User",
            body: message.text,
            uri: `/${conversation?.user}`
        });
        return;
    }
    if (!device.isVisible() && setting?.message) {
        notify.send({
            title: conversation?.user?.name ?? "User",
            body: message.text,
            uri: `/${message.conversationId}`
        });
    }
}

const handleUpdateUser = (payload: Partial<IUser>) => {
    store.dispatch(conversationAction.updateUser(payload));
}

type Timeout = ReturnType<typeof setTimeout>;
const conversationTimers: Map<string, Timeout> = new Map();
const handleTyping = (payload: ITyping) => {
    store.dispatch({
        type: UPDATE,
        payload: {
            _id: payload.conversationId,
            isTyping: payload.status
        } as any
    })
    if (payload.status) {
        if (conversationTimers.has(payload.conversationId)) {
            clearTimeout(conversationTimers.get(payload.conversationId)!);
        }
        conversationTimers.set(payload.conversationId, setTimeout(() => {
            store.dispatch({
                type: UPDATE,
                payload: {
                    _id: payload.conversationId,
                    isTyping: false
                } as any
            })
        }, conversationAction.typingTimeout * 1000));
    }
}
window.addEventListener("visibilitychange", () => {
    socket.emit("user status", { active: document.visibilityState === "visible" });
    if (device.isVisible()) {
        handleWakeup();
    }
});

const handleWakeup = () => {
    const state = store.getState();
    if (!state.conversation.active) {
        return;
    }
    const conversation = state.conversation.data.find(a => a._id === state.conversation.active);
    if (!conversation) {
        return;
    }
    
    store.dispatch(notificationAction.clearByRef(conversation._id) as any);
    store.dispatch(conversationAction.updateSeen(conversation.messages) as any);
}
