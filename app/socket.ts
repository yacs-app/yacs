import io from "socket.io-client";
import { IMessage } from "./store/conversation/types";
export let socket: SocketIOClient.Socket;
import store from "./store";
import * as conversationAction from "./store/conversation/action";
import { IUser } from "./store/user/types";

export const connect = (token: string) => {
    socket = io(`?token=${token}`);
    socket.on("connect", handleConnect);
    socket.on("message", handleMessage);
    socket.on("online status", handleOnlineStatusChange);
};

const handleConnect = () => {
    // pass
};

const handleMessage = (message: IMessage, user?: IUser) => {
    store.dispatch(conversationAction.addMessage(message));
    if (user) {
        store.dispatch(conversationAction.update({ _id: message.conversationId, user }))
    }
};

const handleOnlineStatusChange = (payload: any) => {
    store.dispatch(conversationAction.updateOnlineStatus(payload));
}
