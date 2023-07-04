import { ConversationEvent } from "dto/events";
import { Conversation } from "./conversation.model";
import { Message } from "../message/message.model";
import type User from "../user/User";
import { io } from "../server";

export const createConnection = async (currentUser: User, user: User) => {
    let conversation = await Conversation.findOne({
        usersId: [user._id, currentUser._id],
    });
    if (conversation) {
        return conversation;
    }
    conversation = await Conversation.create({
        userId: currentUser._id,
        usersId: [user._id, currentUser._id],
    });
    const message = await Message.model.create({
        userId: currentUser._id,
        conversationId: conversation._id,
        type: "info",
        text: "New connection",
    });
    conversation.messages = [new Message(message)];
    conversation.user = currentUser;
    io.to(user.id).emit(ConversationEvent.CREATE, conversation);
    if (!user.isConnected && user.notification.setting.accept) {
        user.notification.send({
            title: `${currentUser.name}`,
            body: `Hi, let's connect`,
            data: {
                uri: `/${conversation.id}`,
            },
        });
    }
    return conversation;
};
