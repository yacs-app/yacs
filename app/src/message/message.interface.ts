import type { Receiver, Sender } from "webshare";
import type { IUser } from "../user/types";
import { MessageStatus, Types } from "./types";

export type MessageTypes = "message" | "info" | "image" | "file" | "call";
export interface IParentMessage {
    _id: string;
    text: string;
}

export type MessageEventPayload = Omit<IMessage, "key">;

export interface IMessage {
    key: string;
    _id?: string;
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
}

export interface IAddMessage {
    type: typeof Types.ADD;
    payload: IMessage;
}

export interface IRemoveMessage {
    type: typeof Types.REMOVE;
    payload: IMessage;
}

export interface IUpdateMessage {
    type: Types.UPDATE;
    payload: Partial<IMessage>;
}

export interface IUpdateMessageKey {
    type: Types.UPDATE_KEY;
    payload: Partial<IMessage>;
}

export interface IRemoveAll {
    type: Types.REMOVE_ALL;
    conversationId: string;
    payload: string[];
}

export interface IPrepend {
    type: Types.PREPEND;
    conversationId: string;
    payload: IMessage[];
}
export interface ISet {
    type: Types.SET;
    conversationId: string;
    payload: IMessage[];
}

export interface IMessageState {
    [conversationId: string]: IMessage[];
}

export type MessageActions = ISet | IUpdateMessageKey | IUpdateMessage | IAddMessage | IRemoveMessage | IRemoveAll | IPrepend;
