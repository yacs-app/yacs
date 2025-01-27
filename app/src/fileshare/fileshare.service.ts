import { MessageEvent } from "@yacs/dto/events";
import { type IConversation } from "../conversation/types";
import { type IMessage } from "../message/message.interface";
import { sendMessage } from "../message/message.service";
import { MessageStatus } from "../message/types";
import { getSocket } from "../socket";
import { type Dispatch, store } from "../store";
import { messageActions } from "src/message/redux/message-slice";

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
  const messageFilter = { _id: message._id!, conversationId: message.conversationId };
  const fileshare = await import("../fileshare");
  const sender = fileshare.send(message._id!, file);
  sender.on("open", () => {
    store.dispatch(messageActions.update({ ...messageFilter, label: "connection open" }));
  });

  sender.on("close", () => {
    store.dispatch(messageActions.update({ ...messageFilter, label: "connection closed" }));
  });

  sender.on("connected", () => {
    store.dispatch(messageActions.update({ ...messageFilter, label: "connected", _error: "" }));
  });

  sender.on("cancelled", () => {
    store.dispatch(messageActions.update({ ...messageFilter, status: MessageStatus.CANCELLED }));
    getSocket().emit(MessageEvent.UPDATE, {
      _id: message._id,
      status: MessageStatus.CANCELLED,
    });
  });
  sender.on("error", (err) => {
    store.dispatch(messageActions.update({ ...messageFilter, _error: err.message, label: "waiting for retry..." }));
  });
}

export const acceptFile = (message: IMessage) => async (dispatch: Dispatch) => {
  const socket = getSocket();
  try {
    const messageFilter = { _id: message._id!, conversationId: message.conversationId };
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
    dispatch(messageActions.update({ ...updatedPayload, receiver, label: "opening connection..." }));
    receiver.on("open", () => {
      dispatch(messageActions.update({ ...messageFilter, label: "connection open, connecting..." }));
    });
    receiver.on("disconnected", () => {
      dispatch(messageActions.update({ ...messageFilter, label: "disconnected" }));
    });

    receiver.on("error", (err) => {
      socket.emit(MessageEvent.UPDATE, { _id: message._id, error: err });
      dispatch(
        messageActions.update({
          ...messageFilter,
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
      dispatch(messageActions.update({ ...messageFilter, status: MessageStatus.COMPLETED }));
    });

    receiver.on("cancelled", () => {
      dispatch(messageActions.update({ ...message, status: MessageStatus.CANCELLED, label: "" }));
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
      dispatch(messageActions.update({ ...messageFilter, label: "connected", _error: "" }));
    });

    receiver.on("incoming", () => {
      dispatch(messageActions.update({ ...messageFilter, label: "incoming data", _error: "" }));
    });

    receiver.on("reconnect", () => {
      dispatch(messageActions.update({ ...messageFilter, label: "reconnecting..." }));
      socket.emit(MessageEvent.UPDATE, {
        _id: message._id!,
        label: "reconnecting...",
      });
    });
  } catch (err: any) {
    dispatch(messageActions.update({ ...message, _error: err.message }));
  }
};

export const cancelFile = (message: IMessage) => async (dispatch: Dispatch) => {
  const messageFilter = { _id: message._id, conversationId: message.conversationId };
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
    messageActions.update({
      ...messageFilter,
      status: MessageStatus.CANCELLED,
      label: "",
      _error: "",
    }),
  );
};
