import { IMessage, Types, MessageStatus } from "../conversation/types";
import { Dispatch } from "redux";
import { AppState } from "..";
import { socket } from "../../socket";
import { MessageEvents } from "./types";
import fileshare from "../../fileshare";
import { sleep } from "../../libs/timer";

export const handleFileAccept = (payload: IMessage) => async (dispatch: Dispatch, getState: () => AppState) : Promise<any> => {
    try {
    const minload = { _id: payload._id, conversationId: payload.conversationId };
    const defaultState: any = { type: Types.UPDATE_MESSAGE, payload };
    const message = getMessage(payload, getState);
    if (!message) {
        return defaultState;
    }
    if (message.status === payload.status) {
        return defaultState;
    }
    if (!message.file) {
        dispatch({
            type: Types.UPDATE_MESSAGE,
            payload: { ...minload, error: "file is not available", label: "", status: MessageStatus.CANCELLED }
        });
        socket.emit(MessageEvents.UPDATE, {
            _id: message._id,
            status: MessageStatus.CANCELLED,
            error: "file is not available",
        });
        return defaultState;
    }
    const sender = fileshare.send(message._id!, message.file as File);
    
    dispatch({
        type: Types.UPDATE_MESSAGE,
        payload: {...payload, sender, label: "connecting..."}
    });
    let hasErr = false;
    sender.on("open", () => {
        dispatch({
            type: Types.UPDATE_MESSAGE,
            payload: {...minload, label: "connection open, connecting..."}
        });
    });
    sender.on("disconnected", () => {
        dispatch({
            type: Types.UPDATE_MESSAGE,
            payload: {...minload, label: "disconnected"}
        });
    });
    sender.on("error", err => {
        console.error("PEER;", err);
        if (hasErr) {
            return;
        }
        hasErr = true;
        socket.emit(MessageEvents.UPDATE, { _id: message._id, error: err });
        dispatch({
            type: Types.UPDATE_MESSAGE, payload: {
            _id: message._id, conversationId: message.conversationId, error: err, label: ""
        }});
    });

    sender.on("connect", () => {
        dispatch({
            type: Types.UPDATE_MESSAGE,
            payload: { ...minload, label: "connected"}
        })
    });

    sender.on("accept", () => {
        dispatch({
            type: Types.UPDATE_MESSAGE,
            payload: { ...minload, label: "sending file"}
        })
    });

    sender.on("progress", (file, bytes) => {
        const progress = Math.ceil(bytes * 100 / message.size!);
        dispatch({
            type: Types.UPDATE_MESSAGE,
            payload: {
                _id: message._id,
                conversationId: message.conversationId,
                progress,
                status: MessageStatus.PROGRESS
            }
        });
    });

    sender.on("complete", () => {
        dispatch({
            type: Types.UPDATE_MESSAGE,
            payload: { ...minload, label: "file uploaded, yet to be downloaded." }
        });
    });

    sender.on("cancel", () => {
        console.log("cancelling event trigger");
        dispatch({ type: Types.UPDATE_MESSAGE, payload: { ...message, label: "", status: MessageStatus.CANCELLED }});
        sleep(3000).then(() => {
            sender.close();
            dispatch({ type: Types.UPDATE_MESSAGE, payload: { ...minload, label: "connection closed" }});
        });
    });

    return {
        type: Types.UPDATE_MESSAGE, payload: message
    }
    } catch(err) {
        dispatch({
            type: Types.UPDATE_MESSAGE, payload: { ...payload, error: err.message }
        })
    }
}


const getMessage = ( payload: IMessage, getState: () => AppState ) => {
    return getState().conversation.data.find(c => c._id === payload.conversationId)?.messages.find(m => m._id === payload._id);
}

export const acceptFile = (message: IMessage) => async (dispatch: Dispatch, getState: () => AppState) => {
    try {
        const minload = { _id: message._id, conversationId: message.conversationId };
        const updatedPayload = await new Promise<IMessage>((resolve, reject) => {
            socket.emit(MessageEvents.UPDATE, { _id: message._id, status: MessageStatus.ACCEPTED }, (data?: any) => {
                if (!data || data.error) {
                    reject(data?.error);
                } else {
                    resolve(data);
                }
            });
        });

        await sleep(2000);
        if (getMessage(message, getState)?.status === MessageStatus.CANCELLED) {
            return defaultStatus;
        }
        const receiver = fileshare.receive(message._id!);
        receiver.on("open", () => {
            dispatch({
                type: Types.UPDATE_MESSAGE,
                payload: {...minload, label: "connection open, connecting..."}
            });
        });
        receiver.on("disconnected", () => {
            dispatch({
                type: Types.UPDATE_MESSAGE,
                payload: {...minload, label: "disconnected"}
            });
        });
        dispatch({
            type: Types.UPDATE_MESSAGE,
            payload: {...updatedPayload, receiver, label: "connecting..."}
        });

        let hasErr = false;
        receiver.on("error", err => {
            console.error("PEER", err);
            if (hasErr) {
                return;
            }
            hasErr = true;
            socket.emit(MessageEvents.UPDATE, { _id: message._id, error: err });
            dispatch({ type: Types.UPDATE_MESSAGE, payload: {
                _id: message._id, conversationId: message.conversationId, error: err, label: ""
            }});
        });

        receiver.on("progress", (file, bytes) => {
            const progress = Math.ceil(bytes * 100 / message.size!);
            dispatch({
                type: Types.UPDATE_MESSAGE,
                payload: { _id: message._id, conversationId: message.conversationId, progress, status: MessageStatus.PROGRESS }
            })
        });

        receiver.on("complete", (file) => {
            downloadFile(file);
            socket.emit(MessageEvents.UPDATE, {
                _id: message._id,
                status: MessageStatus.COMPLETED,
                label: ""
            }, (updated: IMessage) => {
                dispatch({
                    type: Types.UPDATE_MESSAGE,
                    payload: updated
                });
            });
            // closing connection 3 second after download completed.
            sleep(3000).then(() => {
                receiver.close();
                dispatch({ type: Types.UPDATE_MESSAGE, payload: { ...minload, label: "connection closed" }})
            });
        });

        receiver.on("cancel", () => {
            console.log("cancelling event trigger");
            dispatch({type: Types.UPDATE_MESSAGE, payload: { ...message, status: MessageStatus.CANCELLED, label: "" }})
            sleep(2000).then(() => {
                receiver.close();
                dispatch({ type: Types.UPDATE_MESSAGE, payload: { ...minload, label: "connection closed" }})
            });
        });

        receiver.on("connect", () => {
            dispatch({
                type: Types.UPDATE_MESSAGE,
                payload: { ...minload, label: "connected" }
            })
        });

        receiver.on("incoming", () => {
            dispatch({
                type:Types.UPDATE_MESSAGE,
                payload: { ...minload, label: "incoming" }
            })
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
        payload: { ...minload, status: MessageStatus.CANCELLED }
    });
};

export const handleFileTransferCompleted = (payload: IMessage) => (dispatch: Dispatch, getState: () => AppState) => {
    dispatch({ type: Types.UPDATE_MESSAGE, payload: { ...payload, label: "" } });
    const message = getMessage(payload, getState);
    if (message?.sender) {
        message.sender.close();
        dispatch({ type: Types.UPDATE_MESSAGE, payload: { ...payload, label: "connection closed" } });
    }
}
