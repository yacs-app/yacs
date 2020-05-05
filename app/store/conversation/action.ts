import { ADD_MESSAGE,
    IConversation,
    ADD,
    FETCH, FETCH_ALL,
    IMessage,
    UPDATE,
    IAddMessage,
    IUpdate,
    IUpdateUser,
    IUpdateMessage,
    Types,
    MessageStatus,
    IConversationState
} from "./types";

import { Dispatch } from "redux";
import Axios from "axios";
import { socket } from "../../socket";
import * as notification from "../../libs/notification";
import Photo from "../../libs/Photo";
import { truncate } from "../../libs/string";
import shortid from "shortid";

export const typingTimeout = 5;

export const renderMessageStatus = (message: IMessage) => {
    if (message.type === "file") {
        switch(message.status) {
            case MessageStatus.SENDING:
                return "requesting...";
            case MessageStatus.SENT:
                return "request sent";
            case MessageStatus.DELIVERED:
                return "request delivered";
            case MessageStatus.SEEN:
                return "request seen";
            case MessageStatus.ACCEPTED:
                return "downloading";
        }
    }
    switch(message.status) {
        case MessageStatus.SENDING:
            return "sending...";
        case MessageStatus.SENT:
            return "sent";
        case MessageStatus.DELIVERED:
            return "delivered";
        case MessageStatus.SEEN:
            return "seen";
    }
}

export const updateState = (payload: Partial<IConversationState>) => ({
    type: Types.UPDATE_STATE, payload
});

export const setActive = (id: string) => {
    notification.closeInstances(id);
    return {
        type: Types.SET_ACTIVE, payload: id
    }
}

export const add = () => async (dispatch: Dispatch) => {
    const { data } = await Axios.post("/api/conversations");
    dispatch({type: ADD, payload: data});
    return data;
};

export const fetchAll = () => async (dispatch: Dispatch) => {
    const { data } = await Axios.get<{rows: IConversation[]}>("/api/conversations");
    dispatch(updateState({ isLoading: true }));
    data.rows.forEach(c => {
        c.isFetching = false;
        c.isFetched = false;
        c.messages.forEach(m => {
            m.key = m._id!
        });
        c.createdAt = new Date(c.createdAt);
        c.updatedAt = new Date(c.updatedAt);
    });
    dispatch({type: FETCH_ALL, payload: data.rows});
    dispatch(updateState({ isLoading: false }));
    return data.rows;
};

export const fetch = (conversationId: string) => async (dispatch: Dispatch) => {
    dispatch({ type: UPDATE, payload: { _id: conversationId, isFetching: true } })
    const { data } = await Axios.get<IConversation>(`/api/conversations/${conversationId}`);
    data.messages.forEach(message => {
        message.key = message._id!;
        message.label = renderMessageStatus(message);
        if (!message.isAuthor && message.status !== MessageStatus.SEEN) {
            socket.emit("update message", {_id: message._id, status: MessageStatus.SEEN});
            message.status = MessageStatus.SEEN;
        }
    });
    dispatch({ type: FETCH, payload: {...data, isFetching: false } });
    return data;
};

export const remove = (conversation: IConversation) => async (dispatch: Dispatch) => {
    dispatch({ type: Types.REMOVE, payload: conversation });
    await Axios.delete("/api/conversations/" + conversation._id);
};

export const updateUser = (payload: any): IUpdateUser => ({ type: Types.UPDATE_USER, payload });
export const update = (payload: any): IUpdate => {
    return { type: UPDATE, payload };
};

export const addReply = (message: IMessage) => {
    return { type: UPDATE, payload: {
        _id: message.conversationId,
        reply: {
            _id: message._id,
            text: truncate(message.text, 180)
        }
    }}
}

const scrollToBottom = () => {
    const objDiv = document.querySelector(".chat-message")!;
    setTimeout(() => {
        objDiv.scrollTop = objDiv.scrollHeight;
    }, 100);
}

export const sendMessage = (conversation: IConversation, text: string) => async (dispatch: Dispatch) => {
    const key = (new Date()).getTime().toString();
    const payload: IMessage = {
        key,
        text,
        type: "message",
        isAuthor: true,
        conversationId: conversation._id,
        createdAt: new Date(),
        parent: conversation.reply,
        status: MessageStatus.SENDING,
    }
    payload.label = renderMessageStatus(payload);
    dispatch({
        type: ADD_MESSAGE,
        payload
    });
    if (conversation.reply) {
        dispatch({type: UPDATE, payload: {_id: conversation._id, reply: undefined}});
    }
    scrollToBottom();
    const message = await new Promise((res: (message: IMessage) => void, rej) => {
        socket.emit("message", {
            conversation_id: conversation._id, text, parent: conversation.reply
        }, res);
    });
    dispatch({
        type: Types.UPDATE_MESSAGE_KEY,
        payload: { ...message, key, label: renderMessageStatus(message) }
    });
    return message;
};

export const addMessage = (message: IMessage): IAddMessage  => {
    return { type: ADD_MESSAGE, payload: message }
};

export const updateMessage = (message: IMessage): IUpdateMessage => {
    if (message.status) {
        message.label = renderMessageStatus(message);
    }
    return { type: Types.UPDATE_MESSAGE, payload: message }
};

export const removeMessage = () => {
    // pass
};

export const updateSeen = (messages: IMessage[]) => (dispatch: Dispatch) => {
    messages.forEach(message => {
        if(!message.isAuthor && message.status !== MessageStatus.SEEN) {
            socket.emit("update message", {_id: message._id, status: MessageStatus.SEEN});
            dispatch({
                type: Types.UPDATE_MESSAGE,
                payload: {...message, status: MessageStatus.SEEN}
            });
        }
    })
}

const conversationTyping: Map<string, { timer?: any, status: boolean }> = new Map(); 
export const sendTyping = (conversationId: string, status: boolean) => {
    if (conversationTyping.has(conversationId)) {
        if (conversationTyping.get(conversationId)?.status === status) {
            return;
        }
    }
    socket.emit("typing", { conversationId, status});
    conversationTyping.set(conversationId, {status});
    clearTyping(conversationId);
}

const clearTyping = (id: string) => {
    if (conversationTyping.get(id)?.timer) {
        clearTimeout(conversationTyping.get(id)?.timer);
        console.log("timeout clear");
    }
    conversationTyping.get(id)!.timer = setTimeout(() => {
        conversationTyping.delete(id);
    }, typingTimeout * 1000);
}

export const sendImage = (conversation: IConversation, file: File) => async (dispatch: Dispatch) => {
    const photo = await Photo.createFromFile(file);
    const formData = new FormData();
    formData.append("file", (await photo?.blob(80))!, photo?.name);
    const key = (new Date()).getTime().toString();
    const payload: IMessage = {
        key,
        text: "Photo",
        type: "image",
        isAuthor: true,
        conversationId: conversation._id,
        createdAt: new Date(),
        parent: conversation.reply,
        status: MessageStatus.SENDING,
        thumb: photo?.resize(250, 200).url(80)!
    }
    payload.label = renderMessageStatus(payload);
    dispatch({
        type: ADD_MESSAGE,
        payload
    });
    if (conversation.reply) {
        dispatch({type: UPDATE, payload: {_id: conversation._id, reply: undefined}});
    }
    scrollToBottom();
    const { data: message } = await Axios.post(`/api/conversations/${conversation._id}/send-file`, formData);
    dispatch({
        type: Types.UPDATE_MESSAGE_KEY,
        payload: { ...message, key, label: renderMessageStatus(message) }
    });
    return message;
}

export const sendFile = (conversation: IConversation, file: File) => async (dispatch: Dispatch) => {
    const key = shortid();
    const payload: IMessage = {
        key,
        text: "File",
        type: "file",
        mime: file.type,
        size: file.size,
        isAuthor: true,
        conversationId: conversation._id,
        createdAt: new Date(),
        status: MessageStatus.SENDING
    }
    payload.label = renderMessageStatus(payload);
    dispatch({
        type: ADD_MESSAGE,
        payload
    });
    scrollToBottom();
    const message = await new Promise((res: (message: IMessage) => void, rej) => {
        socket.emit("message", {
            conversation_id: conversation._id, type: "file", text: "File", mime: file.type, size: file.size,
        }, res);
    });
    dispatch({
        type: Types.UPDATE_MESSAGE_KEY,
        payload: { _id: message._id, label: renderMessageStatus(message) }
    });
    return message;
}


export const removeMessages = (conversationId: string, id: Map<string, boolean>) => async (dispatch: Dispatch) => {
    const ids = [ ...id.keys() ];
    dispatch({
        type: Types.REMOVE_MESSAGES,
        conversationId,
        payload: ids
    });
    await Axios.post(`/api/conversations/${conversationId}/messages/remove`, ids);
}

export const fetchNextMessages = (conversation: IConversation) => async (dispatch: Dispatch) => {
    const message = conversation.messages[conversation.messages.length - 1];
    if (!message) {
        return;
    }
    const { data } = await Axios.get<IMessage[]>(`/api/conversations/${conversation._id}/messages?before=${message.createdAt}`)
    dispatch({
        type: Types.PREPEND_MESSAGES,
        conversationId: conversation._id,
        payload: data.map(message => ({...message, label: renderMessageStatus(message)}))
    })
    return data;
}
