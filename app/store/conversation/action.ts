import { ADD_MESSAGE, IConversation, ADD, FETCH, FETCH_ALL, IMessage, UPDATE,
    ONLINE_STATUS,
IAddMessage,
IUpdate,
IOnlineStatus
} from "./types";
import { Dispatch } from "redux";
import Axios from "axios";
import { socket } from "../../socket";

export const add = () => async (dispatch: Dispatch) => {
    const { data } = await Axios.post("/api/conversations");
    dispatch({type: ADD, payload: data});
    return data;
};

export const fetchAll = () => async (dispatch: Dispatch) => {
    const { data } = await Axios.get("/api/conversations");
    dispatch({type: FETCH_ALL, payload: data.rows});
    return data.rows;
};

export const fetch = (conversationId: string) => async (dispatch: Dispatch) => {
    const { data } = await Axios.get<IConversation>(`/api/conversations/${conversationId}`);
    dispatch({type: FETCH, payload: data});
    return data;
};

export const remove = () => {
    // pass
};

export const updateOnlineStatus = (payload: any): IOnlineStatus => ({ type: ONLINE_STATUS, payload });

export const update = (payload: any): IUpdate => {
    return { type: UPDATE, payload };
};

export const sendMessage = (conversation: IConversation, text: string) => async (dispatch: Dispatch) => {
    const message = await new Promise((res, rej) => {
        socket.emit("message", {
            conversation_id: conversation._id,
            text,
        }, res);
    });
    dispatch({
        type: ADD_MESSAGE,
        payload: message
    });
    return message;
};

export const addMessage = (message: IMessage): IAddMessage  => {
    return { type: ADD_MESSAGE, payload: message }
};

export const updateMessage = () => {
    // pass
};

export const removeMessage = () => {
    // pass
};
