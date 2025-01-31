import { Socket } from "socket.io-client";
import * as callAction from "./call/call-service";
import { onCall } from "./call/call-service";
import { ConnectionEvent, ConversationEvent, CallEvent, MessageEvent, UserEvent } from "@yacs/dto/events";
import { onMessage, onMessageUpdate, onRemoveMessages, onMessageRead } from "./message/message-service";

import {
  onConversationUpdate,
  onNewConversation,
  onReconnect,
  onRemoveConversation,
  onTyping,
  onUpdateUser,
  onWakeUp,
} from "./conversation/conversation-service";
import * as device from "./device";

declare global {
  interface Window {
    socket: Socket;
  }
}

export const listenEvents = (socket: Socket) => {
  window.socket = socket;
  let isDisconnected = false;
  const handleConnect = () => {
    if (isDisconnected) {
      onReconnect();
    }
  };

  const handleDisConnect = () => {
    isDisconnected = true;
  };

  socket.on(ConnectionEvent.Connect, handleConnect);
  socket.on(ConnectionEvent.Disconnect, handleDisConnect);
  socket.on(MessageEvent.CREATE, onMessage);
  socket.on(CallEvent.MAKE, onCall);
  socket.on(ConversationEvent.CREATE, onNewConversation);
  socket.on(UserEvent.UPDATE, onUpdateUser);
  socket.on(MessageEvent.UPDATE, onMessageUpdate);
  socket.on(MessageEvent.TYPING, onTyping);
  socket.on(MessageEvent.DELETE, onRemoveMessages);
  socket.on(ConversationEvent.DELETE, onRemoveConversation);
  socket.on(ConversationEvent.UPDATE, onConversationUpdate);
  socket.on(CallEvent.DISCONNECT, callAction.disconnect);
  socket.on(CallEvent.ANSWER, callAction.handleAnswer);
  socket.on(MessageEvent.READ, onMessageRead);
};

window.addEventListener("visibilitychange", () => {
  if (device.isVisible()) {
    onWakeUp();
  }
});
