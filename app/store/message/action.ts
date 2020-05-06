import { IMessage, Types, IUpdateMessage, MessageStatus } from "../conversation/types";
import { Dispatch } from "redux";
import { AppState } from "..";
import FileShare from "../../FileShare";
import { socket } from "../../socket";
import { MessageEvents } from "./types";

export const handleFileAccept = (payload: IMessage) => async (dispatch: Dispatch, getState: () => AppState) : Promise<any> => {
    try {
        const defaultState: any = { type: Types.UPDATE_MESSAGE, payload };
        const state = getState();
        const message = state.conversation.data.find(c => c._id === payload.conversationId)?.messages.find(m => m._id === payload._id);
        if (!message) {
            return defaultState;
        }
        if (message.status === payload.status) {
            return defaultState;
        }
        const share = new FileShare(message._id!);
        const sender = await share.send(message.file as File);
        sender.on("error", err=> {
            console.log("Error sending", err);
        });
        sender.on("progress", (bytes) => {
            const progress = Math.ceil(bytes * 100 / message.size!);
            dispatch({
                type: Types.UPDATE_MESSAGE,
                payload: { _id: message._id, conversationId: message.conversationId, progress, status: MessageStatus.PROGRESS }
            });
        });
    
        sender.on("complete", () => {
            dispatch({
                type: Types.UPDATE_MESSAGE,
                payload: { _id: message._id, conversationId: message.conversationId, status: MessageStatus.COMPLETED }
            });
        });

        sender.on("cancel", () => {
            share.close();
            dispatch({type: Types.UPDATE_MESSAGE, payload: { ...message, status: MessageStatus.CANCELLED }})
        });

        sender.on("reject", () => {
            share.close();
            dispatch({type: Types.UPDATE_MESSAGE, payload: { ...message, status: MessageStatus.REJECTED }})
        });

        return {
            type: Types.UPDATE_MESSAGE, payload: message
        }
    } catch(err) {
        dispatch({
            type: Types.UPDATE_MESSAGE,
            payload: { ...payload, error: err.message }
        });
    }
}


export const acceptFile = (message: IMessage) => async (dispatch: Dispatch) => {
    try {
        const share = new FileShare(message._id!);
        socket.emit("update message", { _id: message._id, status: MessageStatus.ACCEPTED });
        const receiver = await share.receive();

        dispatch({
            type: Types.UPDATE_MESSAGE,
            payload: {
                ...message,
                status: MessageStatus.ACCEPTED
            }
        });
        receiver.on('incoming', function(file) {
            (receiver as any).accept(file) || (receiver as any).reject(file)
        });

        receiver.on("progress", (file, bytes) => {
            const progress = Math.ceil(bytes * 100 / message.size!);
            console.log("receiving bytes", bytes, progress);
            dispatch({
                type: Types.UPDATE_MESSAGE,
                payload: { _id: message._id, conversationId: message.conversationId, progress, status: MessageStatus.PROGRESS }
            })
        });
    
        receiver.on("complete", (file) => {
            socket.emit("update message", {
                _id: message._id,
                status: MessageStatus.COMPLETED
            })
            dispatch({
                type: Types.UPDATE_MESSAGE,
                payload: { _id: message._id, conversationId: message.conversationId, status: MessageStatus.COMPLETED }
            });
            downloadFile(file);
            share.close();
        });

        receiver.on("cancel", () => {
            share.close();
            dispatch({type: Types.UPDATE_MESSAGE, payload: { ...message, status: MessageStatus.CANCELLED }})
        });
        
    } catch(err) {
        dispatch({ type: Types.UPDATE_MESSAGE, payload: { ...message, error: err.message } });
    }
}

export const rejectFile = (message: IMessage) => (dispatch: Dispatch) => {
    socket.emit(MessageEvents.UPDATE, {
        _id: message._id,
        status: MessageStatus.REJECTED
    });
    dispatch({
        type: Types.UPDATE_MESSAGE,
        payload: {
            ...message,
            status: MessageStatus.REJECTED
        }
    });
}

const downloadFile = (file: any) => {
    const blob = new Blob(file.data, { type: file.type });
    const objectURL = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    document.body.appendChild(anchor);
    anchor.href = objectURL;
    anchor.setAttribute("download", file.name);
    anchor.click();
}