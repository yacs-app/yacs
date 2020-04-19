import io from "socket.io-client";
import { IMessage, MessageStatus, UPDATE } from "./store/conversation/types";
import store, { AppState } from "./store";
import * as conversationAction from "./store/conversation/action";
import { IUser } from "./store/user/types";
import * as notify from "./libs/notification";
import * as notificationAction from "./store/notification/action";
import * as device from "./device";
import tonePath from "./assets/chat-sound.mp3";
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
    socket.on("update user", handleUpdateUser);
    socket.on("update message", handleUpdateMessage);
    socket.on("typing", handleTyping);
};

const handleConnect = () => {
    // pass
};

const handleUpdateMessage = (message: IMessage) => {
    store.dispatch(conversationAction.updateMessage({...message, key: message._id!}));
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
    if (isActive) {
        tone.play();
        socket.emit("update message", {_id: message._id, status: MessageStatus.SEEN});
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
    if (setting?.accept && message.type === "info") {
        store.dispatch(notifyPayload as any)
        const i = notify.send({
            
            title: conversation?.user?.name ?? "User",
            body: message.text,
            uri: `/${conversation?.user}`
        });
        if (i) {
            notify.addInstance(message.conversationId, i);
        }
        return;
    }
    if (setting?.message) {
        store.dispatch(notifyPayload);
        const i = notify.send({
            title: conversation?.user?.name ?? "User",
            body: message.text,
            uri: `/${message.conversationId}`
        });
        if (i) {
            notify.addInstance(message.conversationId, i);
        }
    }
}

const handleUpdateUser = (payload: Partial<IUser>) => {
    console.log(payload);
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

if (device.isMobile()) {
    window.addEventListener("visibilitychange", (state) => {
        socket.emit("user status", { active: !document.hidden });
        console.log("Visible", document.hidden);
    });
}
