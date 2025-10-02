import { Conversation } from "@yacs/dto/conversation";
import { Message } from "@yacs/dto/message";
import { User } from "@yacs/dto/user";
import type { IConversation } from "./types";
import type { IUser } from "../user/types";
import type { IMessage } from "../message/message-types";

export const messageSchemaToMessage = (message: Message): IMessage => ({
  ...message,
  isAuthor: message.isAuthor!,
  type: message.type!,
  user: message.user ? userSchemaToUser(message.user) : undefined,
  status: message.status,
  key: message._id!,
  createdAt: new Date(message.createdAt),
});

export const userSchemaToUser = (user: User): IUser => ({
  ...user,
  avatar: user.photo?.thumb,
  lastSeen: new Date(user.lastSeen),
});

export const conversationSchemaToConversation = (conversation: Conversation): IConversation => ({
  ...conversation,
  typing: false,
  createdAt: new Date(conversation.createdAt),
  updatedAt: new Date(conversation.updatedAt),
  unreads: conversation.unreads ?? [],
  user: conversation.user ? userSchemaToUser(conversation.user) : undefined,
  messages: conversation.messages?.map(messageSchemaToMessage) ?? [],
});
