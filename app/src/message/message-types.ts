import type { Receiver, Sender } from "@yacs/webshare";
import type { IUser } from "../user/types";

export enum MessageStatus {
  SENDING = 0,
  SENT = 1,
  DELIVERED = 2,
  SEEN = 3,
  ACCEPTED = 4,
  CANCELLED = 6,
  PROGRESS = 7,
  COMPLETED = 8,
  DECLINED = 9,
}

export type MessageTypes = "message" | "info" | "image" | "file" | "call";
export interface IParentMessage {
  _id: string;
  text: string;
}

export type MessageEventPayload = Omit<IMessage, "key">;

export interface IMessage {
  key: string;
  _id?: string;
  userId?: string;
  text: string;
  status: MessageStatus;
  user?: IUser;
  label?: string;
  conversationId: string;
  isAuthor: boolean;
  type: MessageTypes;
  createdAt: Date;
  parent?: IParentMessage;
  file?: string | File;
  thumb?: string;
  mime?: string;
  size?: number;
  progress?: number;
  _error?: string;
  sender?: Sender;
  receiver?: Receiver;
  transferrate?: number;
  isRead?: boolean;
}

export interface IMessageState {
  [conversationId: string]: IMessage[];
}
