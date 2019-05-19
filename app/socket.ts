import io from "socket.io-client";
import { IMessage } from "./store/conversation/types";
export let socket: any;
import store from "./store";
import * as conversationAction from "./store/conversation/action";

export const connect = (token: string) => {
    console.log('connecting');
    socket = io(`?token=${token}`);
    socket.on("connect", handleConnect);
    socket.on("message", handleMessage);
};

const handleConnect = () => {
    console.log("connected");
}


const handleMessage = (message: IMessage) => {
    store.dispatch(conversationAction.addMessage(message));
}