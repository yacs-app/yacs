import type { Socket } from "socket.io";
import { SocketListener } from "./libs/socket";
import { io } from "./server";
import { CallEvent, ConnectionEvent, MessageEvent, UserEvent } from "@yacs/dto/events";
import { onDeleteMessage, onMessage, onMessageRead, onTyping, onUpdateMessage } from "./message/message-handler";
import { onDisconnect, onStatus, onUpdateOnlineStatus } from "./user/user-handler";
import { onAnswerCall, onDisconnectCall } from "./call/call-handler";
import { createLogger } from "./libs/logger";

const logger = createLogger("socket/main");

export default () => {
  io.on(ConnectionEvent.Connect, handleConnect);
};

const handleConnect = async (socket: Socket) => {
  const listener = new SocketListener(socket);
  socket.join(listener.user.id);
  await listener.user.online(listener.device);
  logger.info("User connected via socket %s", listener.user.id);
  onUpdateOnlineStatus(listener.user, true);
  listener.on(ConnectionEvent.Disconnect, onDisconnect);
  listener.on(MessageEvent.CREATE, onMessage);
  listener.on(MessageEvent.UPDATE, onUpdateMessage);
  listener.on(MessageEvent.DELETE, onDeleteMessage);
  listener.on(UserEvent.STATUS, onStatus);
  listener.on(MessageEvent.TYPING, onTyping);
  listener.on(MessageEvent.READ, onMessageRead);
  listener.on(CallEvent.ANSWER, onAnswerCall);
  listener.on(CallEvent.DISCONNECT, onDisconnectCall);
};
