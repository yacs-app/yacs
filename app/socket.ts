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
    socket.on("update user", handleUpdateUser);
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

const handleUpdateUser = (payload: Partial<IUser>) => {
    console.log(payload);
    store.dispatch(conversationAction.updateUser(payload));
}
