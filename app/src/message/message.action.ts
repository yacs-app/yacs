import { IConversation, UPDATE } from "../conversation/types";
import { Dispatch } from "../store";
import { sleep } from "../../libs/timer";
import Photo from "../../libs/Photo";
import Axios from "axios";
import scrollTo from "animated-scroll-to";
import { MessageEvent } from "dto/lib/events";
import { IAddMessage, IMessage, IRemoveAll, IRemoveMessage, IUpdateMessage, MessageActions } from "./message.interface";
import { MessageStatus, Types } from "./types";
import { truncate } from "../../libs/string";
import * as messageService from "./message.service";
import * as conversationAction from "../conversation/conversation.action";
import { getSocket } from "../socket";
import { storeMedia } from "../db/media";

export function add(payload: IMessage): IAddMessage {
    return { type: Types.ADD, payload };
}

export function set(conversationId: string, payload: IMessage[]): MessageActions {
    return { type: Types.SET, conversationId, payload };
}

export function update(payload: Partial<IMessage>): IUpdateMessage {
    return { type: Types.UPDATE, payload };
}

export function remove(payload: IMessage): IRemoveMessage {
    return { type: Types.REMOVE, payload };
}

export function removeAll(conversationId: string, payload: string[]): IRemoveAll {
    return { type: Types.REMOVE_ALL, conversationId, payload };
}

export const scrollToBottom = async () => {
    const objDiv = document.querySelector(".chat")!;
    if (!objDiv) {
        return;
    }
    await sleep(10);
    scrollTo(objDiv.scrollHeight, {
        elementToScroll: objDiv,
        cancelOnUserAction: true,
    });
};

export const sendImage = (conversation: IConversation, file: File) => async (dispatch: Dispatch) => {
    const photo = await Photo.createFromFile(file);
    const formData = new FormData();
    const blob = (await photo?.compress(1024).blob(80))!;
    formData.append("file", blob, photo?.name);
    const key = new Date().getTime().toString();
    const payload: IMessage = {
        key,
        text: photo!.name!,
        type: "image",
        isAuthor: true,
        conversationId: conversation._id,
        createdAt: new Date(),
        parent: conversation.reply,
        status: MessageStatus.SENDING,
    };
    dispatch({
        type: Types.ADD,
        payload,
    });
    if (conversation.reply) {
        dispatch({ type: UPDATE, payload: { _id: conversation._id, reply: undefined } });
    }
    await scrollToBottom();
    try {
        const { data: message } = await Axios.post(`/api/conversations/${conversation._id}/send-file`, formData);
        await storeMedia(message._id, await blob.arrayBuffer());
        dispatch(conversationAction.updateAndSort({ _id: conversation._id, messages: [message] }));
        dispatch({
            type: Types.UPDATE_KEY,
            payload: { ...message, key },
        });
        return message;
    } catch (err: any) {
        dispatch({
            type: Types.UPDATE_KEY,
            payload: { key, conversationId: conversation._id, error: err.response?.data ?? err.message },
        });
    }
};

export const updateSeen = (conversation: IConversation) => (dispatch: Dispatch) => {
    const socket = getSocket();
    conversation.unreads.forEach((message) => {
        console.log("updating", { message });
        socket.emit(MessageEvent.UPDATE, { _id: message, status: MessageStatus.SEEN }, () => {
            console.log("Updated ");
        });
    });
    dispatch({
        type: UPDATE,
        payload: { _id: conversation._id, unreads: [] },
    });
};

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

export const removeMessages = (conversationId: string, id: Map<string, boolean>) => async (dispatch: Dispatch) => {
    const ids = [...id.keys()];
    dispatch({
        type: Types.REMOVE_ALL,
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
        type: Types.PREPEND,
        conversationId: conversation._id,
        payload: data,
    });
    return data;
};
