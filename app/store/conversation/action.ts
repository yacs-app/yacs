import { ADD_MESSAGE, IConversation, ADD, FETCH } from "./types";
import { Dispatch } from "redux";
import Axios from "axios";
import { socket } from "../../socket";

export const add = () => async (dispatch: Dispatch) => {
    const { data } = await Axios.post("/api/conversations");
    dispatch({type: ADD, payload: data});
    return data;
};

export const fetch = () => async (dispatch: Dispatch) => {
    const {data} = await Axios.get("/api/conversations");
    dispatch({type: FETCH, payload: data.rows});
};

export const remove = () => {

};

export const update = () => {

}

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

export const updateMessage = () => {

}

export const removeMessage = () => {

}
