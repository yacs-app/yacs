import type { Socket } from "socket.io";
import { SocketListener } from "./libs/socket";
import { io } from "./server";
import { CallEvent, ConnectionEvent, EnvelopeEvent, MessageEvent, PeerEvent, UserEvent } from "@yacs/dto/events";
import { onDeleteMessage, onMessage, onMessageRead, onTyping, onUpdateMessage } from "./message/message-handler";
import { onDisconnect, onStatus, refreshPresence } from "./user/user-handler";
import { onAnswerCall, onDisconnectCall } from "./call/call-handler";
import { incomingPayload, onParticipantConnect, onParticipantDisconnect, ringingCallsFor } from "./call/call-service";
import {
  onAckEnvelopes,
  onListPeers,
  onOfferTransfer,
  onPeerDisconnect,
  onRegisterPeer,
  onResolvePeer,
  onSendEnvelope,
  onSyncEnvelopes,
  onTransferTicket,
  onVerifyTransfer,
  onWithdrawTransfer,
} from "./envelope/envelope-handler";
import { deviceRoom } from "./envelope/envelope-service";
import { createLogger } from "./libs/logger";

const logger = createLogger("socket/main");

export default () => {
  io.on(ConnectionEvent.Connect, handleConnect);
};

async function handleConnect(socket: Socket) {
  const listener = new SocketListener(socket);
  socket.join(listener.user.id);
  socket.join(deviceRoom(listener.device.id));
  listener.on(ConnectionEvent.Disconnect, onDisconnect);
  listener.on(MessageEvent.CREATE, onMessage);
  listener.on(MessageEvent.UPDATE, onUpdateMessage);
  listener.on(MessageEvent.DELETE, onDeleteMessage);
  listener.on(UserEvent.STATUS, onStatus);
  listener.on(MessageEvent.TYPING, onTyping);
  listener.on(MessageEvent.READ, onMessageRead);
  listener.on(CallEvent.ANSWER, onAnswerCall);
  listener.on(CallEvent.DISCONNECT, onDisconnectCall);
  listener.on(ConnectionEvent.Disconnect, onPeerDisconnect);
  listener.on(EnvelopeEvent.SEND, onSendEnvelope);
  listener.on(EnvelopeEvent.SYNC, onSyncEnvelopes);
  listener.on(EnvelopeEvent.ACK, onAckEnvelopes);
  listener.on(PeerEvent.REGISTER, onRegisterPeer);
  listener.on(PeerEvent.LIST, onListPeers);
  listener.on(PeerEvent.RESOLVE, onResolvePeer);
  listener.on(PeerEvent.TRANSFER_TICKET, onTransferTicket);
  listener.on(PeerEvent.TRANSFER_VERIFY, onVerifyTransfer);
  listener.on(PeerEvent.TRANSFER_OFFER, onOfferTransfer);
  listener.on(PeerEvent.TRANSFER_WITHDRAW, onWithdrawTransfer);
  socket.data.active = true;
  listener.on(ConnectionEvent.Disconnect, () => onParticipantDisconnect(listener.user.id));
  await onParticipantConnect(listener.user.id);
  for (const call of await ringingCallsFor(listener.user.id)) {
    socket.emit(CallEvent.MAKE, incomingPayload(call));
  }
  logger.info("User connected via socket %s", listener.user.id);
  refreshPresence(listener.user, true);
}
