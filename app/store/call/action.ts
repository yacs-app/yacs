import store from "../index";
import { Types } from "./types";

export const make = (conversationId: string) => {
    store.dispatch({
        type: Types.ACTIVE,
        payload: {
            conversationId,
            messageId: "1"
        }
    });
};

export const disconnect = () => {

};

export const decline = () => {

};

export const cancel = () => {
    store.dispatch({
        type: Types.ACTIVE,
        payload: false
    });
};
