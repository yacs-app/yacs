import io from "socket.io-client";
import { IMessage } from "./store/conversation/types";
export let socket: any;
import store from "./store";
import * as conversationAction from "./store/conversation/action";
import { IUser } from "./store/user/types";

export const connect = (token: string) => {
    socket = io(`?token=${token}`);
    socket.on("connect", handleConnect);
    socket.on("message", handleMessage);
    socket.on("join", handleJoin);
};

const handleConnect = () => {
    // pass
};


const handleMessage = (message: IMessage) => {
    store.dispatch(conversationAction.addMessage(message));
};

const handleJoin = (conversationId: string, user: IUser) => {
    console.log({ conversationId, user });
}
