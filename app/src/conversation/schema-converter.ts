import type { Conversation } from "@yacs/dto/conversation";
import type { Message, ParentMessage } from "@yacs/dto/message";
import type { User } from "@yacs/dto/user";
import type { IConversation } from "./types";
import type { IUser } from "../user/types";
import type { IMessage, IParentMessage, MessageTypes } from "../message/message-types";

const MESSAGE_TYPES = new Set<string>(["message", "info", "image", "file", "call"]);

function toMessageType(type: string): MessageTypes {
  return MESSAGE_TYPES.has(type) ? (type as MessageTypes) : "message";
}

function parentSchemaToParent(parent: ParentMessage): IParentMessage {
  return { _id: parent.id, text: parent.text };
}

export function userSchemaToUser(user: User): IUser {
  return {
    _id: user.id,
    name: user.name,
    isOnline: user.isOnline,
    lastSeen: new Date(user.lastSeen),
    avatar: user.photo?.thumb,
    about: user.about,
    photo: user.photo ? { thumb: user.photo.thumb, large: user.photo.large } : undefined,
    label: user.label,
  };
}

export function messageSchemaToMessage(message: Message): IMessage {
  return {
    key: message.id,
    _id: message.id,
    text: message.text,
    status: message.status,
    user: message.user ? userSchemaToUser(message.user) : undefined,
    conversationId: message.conversationId,
    isAuthor: message.isAuthor,
    type: toMessageType(message.type),
    createdAt: new Date(message.createdAt),
    parent: message.parent ? parentSchemaToParent(message.parent) : undefined,
    file: message.file,
    thumb: message.thumb,
    mime: message.mime,
    size: message.size,
  };
}

export function conversationSchemaToConversation(conversation: Conversation): IConversation {
  return {
    _id: conversation.id,
    isGroup: conversation.isGroup,
    isPublic: conversation.isPublic,
    name: conversation.name,
    code: conversation.code,
    userId: conversation.userId,
    messages: conversation.messages.map(messageSchemaToMessage),
    user: conversation.user ? userSchemaToUser(conversation.user) : undefined,
    typing: false,
    createdAt: new Date(conversation.createdAt),
    updatedAt: new Date(conversation.updatedAt),
    reply: conversation.reply ? parentSchemaToParent(conversation.reply) : undefined,
    unreads: conversation.unreads,
  };
}
