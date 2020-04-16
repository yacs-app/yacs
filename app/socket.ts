import io from "socket.io-client";
import { IMessage } from "./store/conversation/types";
export let socket: SocketIOClient.Socket;
import store, { AppState } from "./store";
import * as conversationAction from "./store/conversation/action";
import { IUser } from "./store/user/types";
import * as notify from "./libs/notification";
import * as notificationAction from "./store/notification/action";

export const connect = (token: string) => {
    socket = io(`?token=${token}`);
    socket.on("connect", handleConnect);
    socket.on("message", handleMessage);
    socket.on("update user", handleUpdateUser);
};

const handleConnect = () => {
    // pass
};

const handleMessage = (message: IMessage, user?: IUser) => {
    const state = store.getState();
    store.dispatch(conversationAction.addMessage(message));
    if (user) {
        store.dispatch(conversationAction.update({ _id: message.conversationId, user }))
    }
    handleNotification(message, state);
};

const handleNotification = (message: IMessage, state: AppState) => {
    const setting = state.auth.user?.notificationSetting;
    const isActive = state.conversation.active === message.conversationId;
    if (isActive) {
        return;
    }
    const conversation = state.conversation.data.find(c => c._id === message.conversationId);
    if (setting?.accept && message.type === "info") {
        store.dispatch(notificationAction.add({
            ref: message.conversationId,
            title: conversation?.user?.name ?? "User",
            body: message.text,
            uri: `/${message.conversationId}`
        }))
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
        store.dispatch(notificationAction.add({
            title: conversation?.user?.name ?? "User",
            body: message.text,
            ref: message.conversationId,
            uri: `/${message.conversationId}`
        }))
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
