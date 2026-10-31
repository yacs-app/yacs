import { MessageStatus, type MessageType } from "@yacs/dto/message-meta";
import type { Receiver, Sender } from "@yacs/webshare";
import type { IUser } from "../user/types";

export { MessageStatus };

export type MessageTypes = MessageType;
export interface IParentMessage {
  _id: string;
  text: string;
}

export interface IMessage {
  _id: string;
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
