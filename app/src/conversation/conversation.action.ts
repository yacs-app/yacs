/* eslint-disable no-unused-expressions */
import {
    type IConversation,
    ADD,
    FETCH,
    FETCH_ALL,
    UPDATE,
    type IUpdate,
    type IUpdateUser,
    Types,
    type IConversationState,
    type INewMessage,
} from "./types";
import type { Dispatch } from "redux";
import Axios from "axios";
import * as notification from "../../libs/notification";
import * as conversationService from "./conversation.service";
import * as messageAction from "../message/message.action";
import { MessageEvent } from "dto/events";
import { getSocket } from "../socket";

export const typingTimeout = 5;

export const updateState = (payload: Partial<IConversationState>) => ({
    type: Types.UPDATE_STATE,
    payload,
});

export const setActive = (id: string) => {
    notification.closeInstances(id);
    return {
        type: Types.SET_ACTIVE,
        payload: id,
    };
};

export const add = () => async (dispatch: Dispatch) => {
    const { data } = await Axios.post("/api/conversations");
    dispatch({ type: ADD, payload: data });
    return data;
};

export const fetchAll = () => async (dispatch: Dispatch) => {
    const data = await conversationService.fetchAll({});
    dispatch(updateState({ isLoading: true }));
    dispatch({ type: FETCH_ALL, payload: data });
    dispatch(updateState({ isLoading: false }));
    return data;
};

export const fetch = (conversationId: string) => async (dispatch: Dispatch) => {
    dispatch({ type: UPDATE, payload: { _id: conversationId, isFetching: true } });
    const data = await conversationService.fetch(conversationId);
    dispatch({ type: FETCH, payload: { ...data, isFetching: false } });
    dispatch(messageAction.set(conversationId, data.messages) as any);
    return data;
};

export const remove = (conversation: IConversation) => async (dispatch: Dispatch) => {
    dispatch({ type: Types.REMOVE, payload: conversation });
    await Axios.delete(`/api/conversations/${conversation._id}`);
};

export const updateUser = (payload: any): IUpdateUser => ({ type: Types.UPDATE_USER, payload });
export const update = (payload: Partial<IConversation>): IUpdate => ({ type: UPDATE, payload });
export const updateAndSort = (payload: AtLeast<IConversation, "_id" | "messages">, isUnread?: boolean): INewMessage => ({
    type: Types.NEW_MESSAGE,
    payload,
    isUnread,
});
const conversationTyping: Map<string, { timer?: any; status: boolean }> = new Map();
export const sendTyping = (conversationId: string, status: boolean) => {
    if (conversationTyping.has(conversationId)) {
        if (conversationTyping.get(conversationId)?.status === status) {
            return;
        }
    }
    getSocket().emit(MessageEvent.TYPING, { conversationId, typing: status });
    conversationTyping.set(conversationId, { status });
    clearTyping(conversationId);
};

const clearTyping = (id: string) => {
    if (conversationTyping.get(id)?.timer) {
        clearTimeout(conversationTyping.get(id)?.timer);
    }
    conversationTyping.get(id)!.timer = setTimeout(() => {
        conversationTyping.delete(id);
    }, typingTimeout * 1000);
};
