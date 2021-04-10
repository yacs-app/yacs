import { Conversation } from "../ext/models/conversation";
import { Message } from "../ext/models/message";
import { User } from "../ext/models/user";
import { IConversation, IMessage } from "../store/conversation/types";
import { IUser } from "../store/user/types";

export const messageSchemaToMessage = (message: Message): IMessage => ({
    ...message,
    user: message.user ? userSchemaToUser(message.user) : undefined,
    status: message.status as any,
    key: message._id!,
    createdAt: new Date(message.createdAt)
});

export const userSchemaToUser = (user: User): IUser => ({
    ...user,
    avatar: user.photo?.thumb,
    lastSeen: new Date(user.lastSeen)
});

export const conversationSchemaToConversation = (conversation: Conversation): IConversation => ({
    ...conversation,
    typing: false,
    createdAt: new Date(conversation.createdAt),
    updatedAt: new Date(conversation.updatedAt),
    unreads: conversation.unreads ?? [],
    user: conversation.user ? userSchemaToUser(conversation.user) : undefined,
    messages: conversation.messages?.map(messageSchemaToMessage) ?? []
});
