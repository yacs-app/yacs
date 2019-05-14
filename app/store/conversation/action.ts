import { ADD_MESSAGE, ConversationInterface } from "./types";
import { Dispatch } from "redux";

export const add = () => {

}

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
