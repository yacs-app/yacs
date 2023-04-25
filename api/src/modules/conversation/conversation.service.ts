import { MessageEvent } from "dto/lib/events";
import User from "../user/User";
import { io } from "../../server";
import { Conversation as ConversationSchema } from "dto/lib/conversation";
import Conversation from "./conversation.model";
import Message from "../message/message.model";
import { toPlainObject } from "../../libs/object";

export async function acceptConversation(conversation: Conversation, currentUser: User) {
    const message = await conversation.accept(currentUser);
    for await (const user of conversation.getUsers(currentUser)) {
        io.to(user.id).emit(MessageEvent.CREATE, message, currentUser);
        if (!user?.isConnected && user.notification.setting.accept) {
            user.notification.send({
                title: `${user.name}`,
                body: message.text,
                data: {
                    uri: `/${conversation.id}`,
                },
            });
        }
    }
    conversation.messages = await conversation.getMessages(currentUser);
    return conversation;
}

export async function attachConversationDetails(conversation: Conversation, user: User) {
    const out: any = conversation.toJSON();
    if (!conversation.isGroup) {
        const recipientId = conversation.getUserId(user);
        if (recipientId) {
            out.user = await User.findById(recipientId, "name tmpName isOnline photo");
        }
    }
    out.unreads = await Message.getUnreads(conversation, user);
    return out;
}

export function buildConversationResponse(conversation: Conversation) {
    return ConversationSchema.encode(toPlainObject(conversation)).finish();
}
