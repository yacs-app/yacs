import { ADD_MESSAGE, ConversationInterface, ADD } from "./types";
import { Dispatch } from "redux";
import Axios from "axios";

export const add = () => async (dispatch: Dispatch) => {
    const { data } = await Axios.post("/api/conversations");
    dispatch({type: ADD, payload: data});
    return data;
};

export const remove = () => {

}

export const update = () => {

}

export const sendMessage = (conversation: ConversationInterface, text: string) => (dispatch: Dispatch) => {
    dispatch({
        type: ADD_MESSAGE,
        conversation,
        message: {text, _id: "lorem"}
    });
};

export const updateMessage = () => {

}

export const removeMessage = () => {

}
