import { Conversation } from "@yacs/dto/conversation";
import { Message } from "@yacs/dto/message";
import { User } from "@yacs/dto/user";
import type { IConversation } from "./types";
import type { IUser } from "../user/types";
import type { IMessage } from "../message/message-types";

export function messageSchemaToMessage(message: Message): IMessage {
  return {
    ...message,
    isAuthor: message.isAuthor!,
    type: message.type!,
    user: message.user ? userSchemaToUser(message.user) : undefined,
    status: message.status,
    key: message._id!,
    createdAt: new Date(message.createdAt),
  };
}

export function userSchemaToUser(user: User): IUser {
  return {
    ...user,
    avatar: user.photo?.thumb,
    lastSeen: new Date(user.lastSeen),
  };
}

export function conversationSchemaToConversation(conversation: Conversation): IConversation {
  return {
    ...conversation,
    typing: false,
    createdAt: new Date(conversation.createdAt),
    updatedAt: new Date(conversation.updatedAt),
    unreads: conversation.unreads ?? [],
    user: conversation.user ? userSchemaToUser(conversation.user) : undefined,
    messages: conversation.messages?.map(messageSchemaToMessage) ?? [],
  };
}
