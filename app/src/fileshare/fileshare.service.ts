import { MessageEvent } from "dto/events";
import { type IConversation } from "../conversation/types";
import { update } from "../message/message.action";
import { type IMessage } from "../message/message.interface";
import { sendMessage } from "../message/message.service";
import { MessageStatus } from "../message/types";
import { getSocket } from "../socket";
import { type Dispatch, store } from "../store";

export function humanFileSize(bytes: number) {
    const thresh = 1024;
    if (Math.abs(bytes) < thresh) {
        return `${bytes} B`;
    }
    const units = ["kB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"];
    let u = -1;
    do {
        bytes /= thresh;
        ++u;
    } while (Math.abs(bytes) >= thresh && u < units.length - 1);
    return `${bytes.toFixed(1)} ${units[u]}`;
}

export async function sendFile(conversation: IConversation, file: File) {
    const message = await sendMessage(conversation, {
        conversationId: conversation._id,
        type: "file",
        text: file.name,
        mime: file.type,
        size: file.size,
    });
    const minload = { _id: message._id!, conversationId: message.conversationId };
    const fileshare = await import("../fileshare");
    const sender = fileshare.send(message._id!, file);
    sender.on("open", () => {
        store.dispatch(update({ ...minload, label: "connection open" }));
    });

    sender.on("close", () => {
        store.dispatch(update({ ...minload, label: "connection closed" }));
    });

    sender.on("connected", () => {
        store.dispatch(update({ ...minload, label: "connected", _error: "" }));
    });

    sender.on("cancelled", () => {
        store.dispatch(update({ ...minload, status: MessageStatus.CANCELLED }));
        getSocket().emit(MessageEvent.UPDATE, {
            _id: message._id,
            status: MessageStatus.CANCELLED,
        });
    });
    sender.on("error", (err) => {
        store.dispatch(update({ ...minload, _error: err.message, label: "waiting for retry..." }));
    });
}

export const acceptFile = (message: IMessage) => async (dispatch: Dispatch) => {
    const socket = getSocket();
    try {
        const minload = { _id: message._id!, conversationId: message.conversationId };
        const updatedPayload = await new Promise<IMessage>((resolve, reject) => {
            socket.emit(MessageEvent.UPDATE, { _id: message._id, status: MessageStatus.ACCEPTED }, (data?: any) => {
                if (!data || data.error) {
                    reject(data?.error);
                } else {
                    resolve(data);
                }
            });
        });
        const fileshare = await import("../fileshare");
        const receiver = fileshare.receive(message._id!);
        dispatch(update({ ...updatedPayload, receiver, label: "opening connection..." }));
        receiver.on("open", () => {
            dispatch(update({ ...minload, label: "connection open, connecting..." }));
        });
        receiver.on("disconnected", () => {
            dispatch(update({ ...minload, label: "disconnected" }));
        });

        receiver.on("error", (err) => {
            socket.emit(MessageEvent.UPDATE, { _id: message._id, error: err });
            dispatch(
                update({
                    _id: message._id,
                    conversationId: message.conversationId,
                    _error: err.message,
                    label: "",
                }),
            );
        });

        receiver.on("completed", (file) => {
            receiver.download(file);
            socket.emit(MessageEvent.UPDATE, {
                _id: message._id,
                status: MessageStatus.COMPLETED,
                label: "",
            });
            dispatch(update({ ...minload, status: MessageStatus.COMPLETED }));
        });

        receiver.on("cancelled", () => {
            dispatch(update({ ...message, status: MessageStatus.CANCELLED, label: "" }));
            socket.emit(MessageEvent.UPDATE, {
                _id: message._id,
                status: MessageStatus.CANCELLED,
            });
            socket.emit(MessageEvent.UPDATE, {
                _id: message._id,
                noPersist: true,
                label: "",
            });
        });

        receiver.on("connected", () => {
            dispatch(update({ ...minload, label: "connected", _error: "" }));
        });

        receiver.on("incoming", () => {
            dispatch(update({ ...minload, label: "incoming data", _error: "" }));
        });

        receiver.on("reconnect", () => {
            dispatch(update({ ...minload, label: "reconnecting..." }));
            socket.emit(MessageEvent.UPDATE, {
                _id: message._id!,
                label: "reconnecting...",
            });
        });
    } catch (err: any) {
        dispatch(update({ ...message, _error: err.message }));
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
    getSocket().emit(MessageEvent.UPDATE, {
        _id: message._id,
        status: MessageStatus.CANCELLED,
    });
    dispatch(
        update({
            ...minload,
            status: MessageStatus.CANCELLED,
            label: "",
            _error: "",
        }),
    );
};
