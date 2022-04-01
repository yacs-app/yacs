import { CallEvent } from "dto/lib/events";
import { io } from "../../server";
import type { ISocket } from "../../socket";
import Message, { MessageStatus } from "../message/message.model";

interface IAnswerPayload {
    messageId: string;
}

export const onAnswerCall = async (socket: ISocket, payload: IAnswerPayload) => {
    const currentUser = socket.user;
    const message = await Message.findById(payload.messageId);
    if (!message) {
        return;
    }
    await message.update({
        status: MessageStatus.ACCEPTED,
    });

    const conversation = await message.getConversation();
    if (!conversation || !conversation.hasUser(currentUser)) {
        return;
    }
    const userId = conversation.getUserId(currentUser);
    if (!userId) {
        return;
    }
    io.to(userId).emit(CallEvent.ANSWER, { messageId: message.attributes.id, conversationId: conversation.id });
};

interface ICallDisconnectPayload {
    messageId: string;
    duration: number;
}

export const onDisconnectCall = async (socket: ISocket, payload: ICallDisconnectPayload) => {
    const currentUser = socket.user;
    const message = await Message.findById(payload.messageId);
    if (!message) {
        return;
    }
    await message.update({
        size: payload.duration,
    });
    const conversation = await message.getConversation();
    if (!conversation || !conversation.hasUser(currentUser)) {
        return;
    }
    const userId = conversation.getUserId(currentUser);
    if (!userId) {
        return;
    }
    io.to(userId).emit(CallEvent.DISCONNECT, { messageId: message.attributes.id, conversationId: conversation.id });
};
