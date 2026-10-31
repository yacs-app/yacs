import type { MessageInitShape } from "@bufbuild/protobuf";
import type { ConversationSchema } from "@yacs/dto/proto/conversation";
import type { MessageSchema, ParentMessageSchema } from "@yacs/dto/proto/message";
import type { PhotoSchema, UserSchema } from "@yacs/dto/proto/user";

type Nullable<T> = T | null | undefined;

export interface PlainPhoto {
  thumb?: string;
  large?: string;
}

export interface PlainUser {
  _id: string;
  name?: Nullable<string>;
  isOnline?: Nullable<boolean>;
  isGuest?: Nullable<boolean>;
  lastSeen?: Nullable<string>;
  isPublic?: Nullable<boolean>;
  photo?: Nullable<PlainPhoto>;
  about?: Nullable<string>;
  label?: Nullable<string[]>;
}

export interface PlainParentMessage {
  _id?: Nullable<string>;
  text?: Nullable<string>;
}

export interface PlainMessage {
  _id: string;
  text?: Nullable<string>;
  status?: Nullable<number>;
  user?: Nullable<PlainUser>;
  file?: Nullable<string>;
  conversationId?: Nullable<string>;
  isAuthor?: Nullable<boolean>;
  type?: Nullable<string>;
  createdAt?: Nullable<string>;
  parent?: Nullable<PlainParentMessage>;
  thumb?: Nullable<string>;
  mime?: Nullable<string>;
  size?: Nullable<number>;
}

export interface PlainConversation {
  _id: string;
  isGroup?: Nullable<boolean>;
  isPublic?: Nullable<boolean>;
  name?: Nullable<string>;
  code?: Nullable<string>;
  userId?: Nullable<string>;
  messages?: Nullable<PlainMessage[]>;
  user?: Nullable<PlainUser>;
  createdAt: string;
  updatedAt: string;
  reply?: Nullable<PlainParentMessage>;
  unreads?: Nullable<string[]>;
}

function optional<T>(value: Nullable<T>) {
  return value ?? undefined;
}

export function photoInit(photo: PlainPhoto): MessageInitShape<typeof PhotoSchema> {
  return { thumb: photo.thumb ?? "", large: photo.large ?? "" };
}

export function userInit(user: PlainUser): MessageInitShape<typeof UserSchema> {
  return {
    id: user._id,
    name: user.name ?? "",
    isOnline: user.isOnline ?? false,
    isGuest: user.isGuest ?? false,
    lastSeen: user.lastSeen ?? "",
    isPublic: user.isPublic ?? false,
    photo: user.photo ? photoInit(user.photo) : undefined,
    about: optional(user.about),
    label: user.label ?? [],
  };
}

export function parentMessageInit(parent: PlainParentMessage): MessageInitShape<typeof ParentMessageSchema> {
  return { id: parent._id ?? "", text: parent.text ?? "" };
}

export function messageInit(message: PlainMessage): MessageInitShape<typeof MessageSchema> {
  return {
    id: message._id,
    text: message.text ?? "",
    status: message.status ?? 0,
    user: message.user ? userInit(message.user) : undefined,
    file: optional(message.file),
    conversationId: message.conversationId ?? "",
    isAuthor: message.isAuthor ?? false,
    type: message.type ?? "message",
    createdAt: message.createdAt ?? "",
    parent: message.parent ? parentMessageInit(message.parent) : undefined,
    thumb: optional(message.thumb),
    mime: optional(message.mime),
    size: optional(message.size),
  };
}

export function conversationInit(conversation: PlainConversation): MessageInitShape<typeof ConversationSchema> {
  return {
    id: conversation._id,
    isGroup: conversation.isGroup ?? false,
    isPublic: conversation.isPublic ?? false,
    name: optional(conversation.name),
    code: optional(conversation.code),
    userId: optional(conversation.userId),
    messages: (conversation.messages ?? []).map(messageInit),
    user: conversation.user ? userInit(conversation.user) : undefined,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
    reply: conversation.reply ? parentMessageInit(conversation.reply) : undefined,
    unreads: conversation.unreads ?? [],
  };
}
