/* eslint-disable no-unused-expressions */
import {
    ADD_MESSAGE,
    IConversation,
    ADD,
    FETCH,
    FETCH_ALL,
    IMessage,
    UPDATE,
    IAddMessage,
    IUpdate,
    IUpdateUser,
    IUpdateMessage,
    Types,
    MessageStatus,
    IConversationState,
} from "./types";

import { Dispatch } from "redux";
import Axios from "axios";
import { socket } from "../../socket";
import * as notification from "../../libs/notification";
import { truncate } from "../../libs/string";
import { scrollToBottom } from "../message/action";
import shortid from "shortid";
import * as conversationService from "../../modules/conversation/conversation.service";
import * as messageService from "../../services/message";
import { MessageEvent } from "dto/lib/events";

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
    return data;
};

export const remove = (conversation: IConversation) => async (dispatch: Dispatch) => {
    dispatch({ type: Types.REMOVE, payload: conversation });
    await Axios.delete(`/api/conversations/${conversation._id}`);
};

export const updateUser = (payload: any): IUpdateUser => ({ type: Types.UPDATE_USER, payload });
export const update = (payload: Partial<IConversation>): IUpdate => ({ type: UPDATE, payload });

export const addReply = (message: IMessage) => ({
    type: UPDATE,
    payload: {
        _id: message.conversationId,
        reply: {
            _id: message._id,
            text: truncate(message.text, 180),
        },
    },
});

export const sendMessage = (conversation: IConversation, text: string) => async (dispatch: Dispatch) => {
    const key = shortid();
    const payload: IMessage = {
        key,
        text,
        type: "message",
        isAuthor: true,
        conversationId: conversation._id,
        createdAt: new Date(),
        parent: conversation.reply,
        status: MessageStatus.SENDING,
    };
    dispatch({
        type: ADD_MESSAGE,
        payload,
    });
    if (conversation.reply) {
        dispatch({ type: UPDATE, payload: { _id: conversation._id, reply: undefined } });
    }
    await scrollToBottom();
    const message = await new Promise((res: (message: IMessage) => void, rej) => {
        socket.emit(
            MessageEvent.CREATE,
            {
                conversationId: conversation._id,
                text,
                parent: conversation.reply,
            },
            res
        );
    });
    dispatch({
        type: Types.UPDATE_MESSAGE_KEY,
        payload: { ...message, key },
    });
    return message;
};

export const addMessage = (message: IMessage): IAddMessage => ({ type: ADD_MESSAGE, payload: message });

export const updateMessage = (message: IMessage): IUpdateMessage => ({ type: Types.UPDATE_MESSAGE, payload: message });

export const updateSeen = (conversation: IConversation) => (dispatch: Dispatch) => {
    conversation.unreads?.forEach((message) => {
        socket.emit(MessageEvent.UPDATE, { _id: message, status: MessageStatus.SEEN });
    });
    dispatch({
        type: UPDATE,
        payload: { _id: conversation._id, unreads: [] },
    });
};

const conversationTyping: Map<string, { timer?: any; status: boolean }> = new Map();
export const sendTyping = (conversationId: string, status: boolean) => {
    if (conversationTyping.has(conversationId)) {
        if (conversationTyping.get(conversationId)?.status === status) {
            return;
        }
    }
    socket.emit("typing", { conversationId, typing: status });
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

export const removeMessages = (conversationId: string, id: Map<string, boolean>) => async (dispatch: Dispatch) => {
    const ids = [...id.keys()];
    dispatch({
        type: Types.REMOVE_MESSAGES,
        conversationId,
        payload: ids,
    });
    await Axios.post(`/api/conversations/${conversationId}/messages/remove`, ids);
};

export const fetchNextMessages = (conversation: IConversation) => async (dispatch: Dispatch) => {
    const message = conversation.messages[conversation.messages.length - 1];
    if (!message) {
        return [];
    }
    const data = await messageService.fetchAll(conversation._id, { before: message.createdAt });
    if (!data.length) {
        return;
    }
    dispatch({
        type: Types.PREPEND_MESSAGES,
        conversationId: conversation._id,
        payload: data,
    });
    return data;
};
