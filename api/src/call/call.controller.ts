import { CallEvent } from "dto/events";
import type { Context } from "../koa";
import type { SocketContext } from "../libs/socket";
import { io } from "../server";
import { Conversation } from "../conversation/conversation.model";
import { Message, MessageStatus } from "../message/message.model";

interface IAnswerPayload {
    messageId: string;
}

export const onAnswerCall = async ({ user: currentUser, data: payload }: SocketContext<IAnswerPayload>) => {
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
    io.to(String(userId)).emit(CallEvent.ANSWER, { messageId: message.attributes.id, conversationId: conversation.id });
};

interface ICallDisconnectPayload {
    messageId: string;
    duration: number;
}

export const onDisconnectCall = async ({ user: currentUser, data: payload }: SocketContext<ICallDisconnectPayload>) => {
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
    io.to(String(userId)).emit(CallEvent.DISCONNECT, { messageId: message.attributes.id, conversationId: conversation.id });
};

export const call = async (ctx: Context) => {
    const currentUser = ctx.state.user;
    const conversation = await Conversation.findById(ctx.params.conversation);
    if (!conversation) {
        ctx.throw(422, "Invalid conversation");
    }
    const message = await Message.create({
        userId: currentUser._id,
        conversationId: conversation._id,
        type: "call",
        text: "Call",
        status: MessageStatus.SENT,
    });
    const user = await conversation.getUser(currentUser);
    if (!user) {
        ctx.throw(422, "Call not possible to receiver found");
    }
    io.to(user.id).emit(CallEvent.MAKE, message);
    ctx.body = message;
};
