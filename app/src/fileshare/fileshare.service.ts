import { MessageEvent } from "@yacs/dto/events";
import { type IConversation } from "../conversation/types";
import { type IMessage, MessageStatus } from "../message/message-types";
import { sendMessage } from "../message/message-service";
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
  sender.addEventListener("open", () => {
    store.dispatch(messageActions.update({ ...messageFilter, sender, label: "connection open" }));
  });

  sender.addEventListener("close", () => {
    store.dispatch(messageActions.update({ ...messageFilter, label: "connection closed" }));
  });

  sender.addEventListener("connected", () => {
    store.dispatch(messageActions.update({ ...messageFilter, label: "connected", _error: "" }));
  });

  sender.addEventListener("cancelled", () => {
    store.dispatch(messageActions.update({ ...messageFilter, status: MessageStatus.CANCELLED }));
    getSocket().emit(MessageEvent.UPDATE, {
      _id: message._id,
      status: MessageStatus.CANCELLED,
    });
  });
  sender.addEventListener("error", ({ detail: err }) => {
    store.dispatch(messageActions.update({ ...messageFilter, _error: err.message, label: "waiting for retry..." }));
  });
}

export function acceptFile(message: IMessage) {
  return async (dispatch: Dispatch) => {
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
      receiver.addEventListener("open", () => {
        dispatch(messageActions.update({ ...messageFilter, label: "connection open, connecting..." }));
      });
      receiver.addEventListener("disconnected", () => {
        dispatch(messageActions.update({ ...messageFilter, label: "disconnected" }));
      });

      receiver.addEventListener("error", ({ detail: err }) => {
        socket.emit(MessageEvent.UPDATE, { _id: message._id, error: err });
        dispatch(
          messageActions.update({
            ...messageFilter,
            _error: err.message,
            label: "",
          }),
        );
      });

      receiver.addEventListener("completed", ({ detail: file }) => {
        receiver.download(file);
        socket.emit(MessageEvent.UPDATE, {
          _id: message._id,
          status: MessageStatus.COMPLETED,
          label: "",
        });
        dispatch(messageActions.update({ ...messageFilter, status: MessageStatus.COMPLETED, label: "" }));
      });

      receiver.addEventListener("cancelled", () => {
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

      receiver.addEventListener("connected", () => {
        dispatch(messageActions.update({ ...messageFilter, label: "connected", _error: "" }));
      });

      receiver.addEventListener("incoming", () => {
        dispatch(messageActions.update({ ...messageFilter, label: "incoming data", _error: "" }));
      });

      receiver.addEventListener("reconnect", () => {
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
}

export function cancelFile(message: IMessage) {
  const messageFilter = { _id: message._id, conversationId: message.conversationId };
  if (message.sender) {
    message.sender.cancel();
  }
  if (message.receiver) {
    message.receiver.cancel();
  }
  store.dispatch(
    messageActions.update({
      ...messageFilter,
      status: MessageStatus.CANCELLED,
      label: "",
      _error: "",
    }),
  );
}
