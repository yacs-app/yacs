import { IMessage, Types, MessageStatus, IConversation, ADD_MESSAGE } from "../conversation/types";
import { Dispatch } from "redux";
import { AppState } from "..";
import { socket } from "../../socket";
import { MessageEvents } from "./types";
import fileshare from "../../fileshare";
import { sleep } from "../../libs/timer";
import shortid from "shortid";

const scrollToBottom = () => {
    const objDiv = document.querySelector(".chat-message")!;
    setTimeout(() => {
        objDiv.scrollTop = objDiv.scrollHeight;
    }, 100);
}


export const sendFile = (conversation: IConversation, file: File) => async (dispatch: Dispatch) => {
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
    }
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
            payload: { ...minload, label: "waiting for connection..." }
        })
    });

    sender.on("close", () => {
        dispatch({
            type: Types.UPDATE_MESSAGE,
            payload: { ...minload, label: "connection closed" }
        })
    });

    sender.on("connected", () => {
        dispatch({
            type: Types.UPDATE_MESSAGE,
            payload: { ...minload, label: "connected", error: "" }
        })
    });
    
    sender.on("progress", (file, bytes) => {
        const progress = Math.ceil(bytes * 100 / message.size!);
        dispatch({
            type: Types.UPDATE_MESSAGE,
            payload: { ...minload, label: "", status: MessageStatus.PROGRESS, progress }
        })
    });

    sender.on("transferrate", bytes => {
        dispatch({
            type: Types.UPDATE_MESSAGE,
            payload: { ...minload, transferrate: bytes }
        })
    })

    sender.on("cancelled", () => {
        dispatch({
            type: Types.UPDATE_MESSAGE,
            payload: { ...minload, status: MessageStatus.CANCELLED }
        })
    })
    return message;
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

        receiver.on("error", err => {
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

        receiver.on("transferrate", bytes => {
            dispatch({
                type: Types.UPDATE_MESSAGE,
                payload: { ...minload, transferrate: bytes }
            })
        })

        receiver.on("completed", () => {
            receiver.download();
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
        });

        receiver.on("cancelled", () => {
            console.log("cancelling event trigger");
            dispatch({type: Types.UPDATE_MESSAGE, payload: { ...message, status: MessageStatus.CANCELLED, label: "" }})
        });

        receiver.on("connected", () => {
            dispatch({
                type: Types.UPDATE_MESSAGE,
                payload: { ...minload, label: "connected", error: "" }
            })
        });

        receiver.on("incoming", () => {
            dispatch({
                type:Types.UPDATE_MESSAGE,
                payload: { ...minload, label: "incoming data" }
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
