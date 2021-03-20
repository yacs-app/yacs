import {
    IMessage, Types, MessageStatus, IConversation, ADD_MESSAGE, UPDATE
} from "../conversation/types";
import { AppState, AsyncDispatch, Dispatch } from "..";
import { socket } from "../../socket";
import { MessageEvents } from "./types";
import { sleep } from "../../libs/timer";
import shortid from "shortid";
import Photo from "../../libs/Photo";
import Axios from "axios";
import scrollTo from "animated-scroll-to";
import { humanFileSize } from "webshare";

export const scrollToBottom = async () => {
    const objDiv = document.querySelector(".chat")!;
    if (!objDiv) {
        return;
    }
    await sleep(10);
    scrollTo(objDiv.scrollHeight, {
        elementToScroll: objDiv,
        cancelOnUserAction: true
    });
};

export const sendImage = (conversation: IConversation, file: File) => async (dispatch: Dispatch) => {
    const photo = await Photo.createFromFile(file);
    const formData = new FormData();
    formData.append("file", (await photo?.compress(1024).blob(80))!, photo?.name);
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
    };
    dispatch({
        type: ADD_MESSAGE,
        payload
    });
    if (conversation.reply) {
        dispatch({ type: UPDATE, payload: { _id: conversation._id, reply: undefined } });
    }
    await scrollToBottom();
    try {
        const { data: message } = await Axios.post(`/api/conversations/${conversation._id}/send-file`, formData);
        dispatch({
            type: Types.UPDATE_MESSAGE_KEY,
            payload: { ...message, key }
        });
        return message;
    } catch (err) {
        dispatch({
            type: Types.UPDATE_MESSAGE_KEY,
            payload: { key, conversationId: conversation._id, error: err.response?.data ?? err.message }
        });
    }
};

export const sendFile = (conversation: IConversation, file: File): AsyncDispatch => async (dispatch) => {
    const key = shortid();
    const payload: IMessage = {
        key,
        text: file.name,
        type: "file",
        mime: file.type,
        size: file.size,
        isAuthor: true,
        conversationId: conversation._id,
        createdAt: new Date(),
        status: MessageStatus.SENDING,
    };

    dispatch({
        type: ADD_MESSAGE,
        payload
    });
    scrollToBottom();
    const message = await new Promise((res: (message: IMessage) => void, rej) => {
        socket.emit("message", {
            conversationId: conversation._id, type: "file", text: file.name, mime: file.type, size: file.size,
        }, res);
    });

    const minload = { _id: message._id!, conversationId: message.conversationId };
    const fileshare = await import("../../fileshare");
    const sender = fileshare.send(message._id!, file);
    dispatch({
        type: Types.UPDATE_MESSAGE_KEY,
        payload: {
            ...message, sender, key
        }
    });

    sender.on("open", () => {
        dispatch({
            type: Types.UPDATE_MESSAGE,
            payload: { ...minload, label: "connection open" }
        });
    });

    sender.on("close", () => {
        dispatch({
            type: Types.UPDATE_MESSAGE,
            payload: { ...minload, label: "connection closed" }
        });
    });

    sender.on("connected", () => {
        dispatch({
            type: Types.UPDATE_MESSAGE,
            payload: { ...minload, label: "connected", error: "" }
        });
    });

    sender.on("progress", (_, bytes) => {
        // const progress = Math.ceil((bytes * 100) / message.size!);
        // dispatch({
        //     type: Types.UPDATE_MESSAGE,
        //     payload: {
        //         ...minload, label: "", status: MessageStatus.PROGRESS, progress
        //     }
        // });
    });

    sender.on("transferrate", (bytes) => {
        console.log("transfer rate", humanFileSize(bytes));
        // dispatch({
        //     type: Types.UPDATE_MESSAGE,
        //     payload: { ...minload, transferrate: bytes }
        // });
    });

    sender.on("cancelled", () => {
        dispatch({
            type: Types.UPDATE_MESSAGE,
            payload: { ...minload, status: MessageStatus.CANCELLED }
        });
        socket.emit(MessageEvents.UPDATE, {
            _id: message._id,
            status: MessageStatus.CANCELLED
        });
    });
    sender.on("error", (err) => {
        dispatch({
            type: Types.UPDATE_MESSAGE,
            payload: { ...minload, error: err.message, label: "waiting for retry..." }
        });
    });
};

export const acceptFile = (message: IMessage) => async (dispatch: Dispatch, getState: () => AppState) => {
    try {
        const minload = { _id: message._id!, conversationId: message.conversationId };
        const updatedPayload = await new Promise<IMessage>((resolve, reject) => {
            socket.emit(MessageEvents.UPDATE, { _id: message._id, status: MessageStatus.ACCEPTED }, (data?: any) => {
                if (!data || data.error) {
                    reject(data?.error);
                } else {
                    resolve(data);
                }
            });
        });
        const fileshare = await import("../../fileshare");
        const receiver = fileshare.receive(message._id!);
        dispatch({
            type: Types.UPDATE_MESSAGE,
            payload: { ...updatedPayload, receiver, label: "opening connection..." }
        });

        receiver.on("open", () => {
            dispatch({
                type: Types.UPDATE_MESSAGE,
                payload: { ...minload, label: "connection open, connecting..." }
            });
        });
        receiver.on("disconnected", () => {
            dispatch({
                type: Types.UPDATE_MESSAGE,
                payload: { ...minload, label: "disconnected" }
            });
        });

        receiver.on("error", (err) => {
            socket.emit(MessageEvents.UPDATE, { _id: message._id, error: err });
            dispatch({
                type: Types.UPDATE_MESSAGE,
                payload: {
                    _id: message._id, conversationId: message.conversationId, error: err.message, label: ""
                }
            });
        });

        // receiver.on("progress", (file, bytes) => {
        //     const progress = Math.ceil((bytes * 100) / file.size);
        //     dispatch({
        //         type: Types.UPDATE_MESSAGE,
        //         payload: {
        //             _id: message._id, conversationId: message.conversationId, progress, status: MessageStatus.PROGRESS
        //         }
        //     });
        // });

        receiver.on("transferrate", (bytes) => {
            console.log("transfer rate", humanFileSize(bytes));
            // dispatch({
            //     type: Types.UPDATE_MESSAGE,
            //     payload: { ...minload, transferrate: bytes }
            // });
        });

        receiver.on("completed", (file) => {
            receiver.download(file);
            socket.emit(MessageEvents.UPDATE, {
                _id: message._id,
                status: MessageStatus.COMPLETED,
                label: ""
            });
            dispatch({
                type: Types.UPDATE_MESSAGE,
                payload: { ...minload, status: MessageStatus.COMPLETED }
            });
        });

        receiver.on("cancelled", () => {
            dispatch({
                type: Types.UPDATE_MESSAGE,
                payload: { ...message, status: MessageStatus.CANCELLED, label: "" }
            });
            socket.emit(MessageEvents.UPDATE, {
                _id: message._id,
                status: MessageStatus.CANCELLED
            });
            socket.emit(MessageEvents.UPDATE, {
                _id: message._id,
                noPersist: true,
                label: ""
            });
        });

        receiver.on("connected", () => {
            dispatch({
                type: Types.UPDATE_MESSAGE,
                payload: { ...minload, label: "connected", error: "" }
            });
        });

        receiver.on("incoming", () => {
            dispatch({
                type: Types.UPDATE_MESSAGE,
                payload: { ...minload, label: "incoming data", error: "" }
            });
        });

        receiver.on("reconnect", () => {
            dispatch({
                type: Types.UPDATE_MESSAGE,
                payload: { ...minload, label: "reconnecting..." }
            });
            socket.emit(MessageEvents.UPDATE, {
                _id: message._id!, label: "reconnecting..."
            });
        });
    } catch (err) {
        dispatch({ type: Types.UPDATE_MESSAGE, payload: { ...message, error: err.message } });
    }
};

export const cancelFile = (message: IMessage) => async (dispatch: Dispatch) => {
    const minload = { _id: message._id, conversationId: message.conversationId };
    if (message.isAuthor && message.sender) {
        message.sender.cancel();
    }
    if (message.receiver) {
        message.receiver.cancel();
    }
    socket.emit(MessageEvents.UPDATE, {
        _id: message._id,
        status: MessageStatus.CANCELLED,
    });
    dispatch({
        type: Types.UPDATE_MESSAGE,
        payload: {
            ...minload, status: MessageStatus.CANCELLED, label: "", error: ""
        }
    });
};
