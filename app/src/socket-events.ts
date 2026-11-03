import { Socket } from "socket.io-client";
import * as callAction from "./call/service";
import { ConnectionEvent, ConversationEvent, CallEvent, MessageEvent, UserEvent } from "@yacs/dto/events";
import { onMessage, onMessageUpdate, onRemoveMessages, onMessageRead, onLocalMessage } from "./message/service";
import { startDelivery } from "./message/delivery";

import {
  onConversationUpdate,
  onNewConversation,
  onReconnect,
  onRemoveConversation,
  onTyping,
  onUpdateUser,
  onWakeUp,
} from "./conversation/service";
import * as device from "./device";

declare global {
  interface Window {
    socket: Socket;
  }
}

export function listenEvents(socket: Socket) {
  window.socket = socket;
  callAction.consumeLaunchParams();
  let isDisconnected = false;
  function handleConnect() {
    socket.emit(UserEvent.STATUS, { active: device.isVisible() });
    if (isDisconnected) {
      onReconnect();
    }
  }

  function handleDisConnect() {
    isDisconnected = true;
  }

  socket.on(ConnectionEvent.Connect, handleConnect);
  socket.on(ConnectionEvent.Disconnect, handleDisConnect);
  socket.on(MessageEvent.CREATE, onMessage);
  socket.on(CallEvent.MAKE, callAction.onCall);
  socket.on(ConversationEvent.CREATE, onNewConversation);
  socket.on(UserEvent.UPDATE, onUpdateUser);
  socket.on(MessageEvent.UPDATE, onMessageUpdate);
  socket.on(MessageEvent.TYPING, onTyping);
  socket.on(MessageEvent.DELETE_ALL, onRemoveMessages);
  socket.on(ConversationEvent.DELETE, onRemoveConversation);
  socket.on(ConversationEvent.UPDATE, onConversationUpdate);
  socket.on(CallEvent.DISCONNECT, callAction.onRemoteDisconnect);
  socket.on(CallEvent.ANSWER, callAction.handleAnswer);
  socket.on(MessageEvent.READ, onMessageRead);
  startDelivery(socket, onLocalMessage);
}

window.addEventListener("visibilitychange", () => {
  if (device.isVisible()) {
    onWakeUp();
  }
});
