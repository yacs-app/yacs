import type { IUser } from "../user/types";
import type Sender from "webshare/src/Sender";
import type Receiver from "webshare/src/Receiver";

export const ADD = "@@conversation/add";
export const FETCH_ALL = "@@conversation/fetch/all";
export const FETCH = "@@conversation/fetch";
export const UPDATE = "@@conversation/update";

export const ADD_MESSAGE = "@@conversation/message/add";
export const ONLINE_STATUS = "@@conversation/user/online-status";

export enum Types {
    UPDATE_STATE = "@@conversation/state/update",
    SET_ACTIVE = "@@conversation/active",
    UPDATE_USER = "@@conversation/user/update",
    REMOVE_MESSAGE = "@@conversation/message/remove",
    REMOVE = "@@conversation/remove",
    REMOVE_MESSAGES = "@@conversations/message/remove_all",
    UPDATE_MESSAGE = "@@conversation/message/update",
    UPDATE_MESSAGE_KEY = "@@conversation/message/key_update",
    PREPEND_MESSAGES = "@@conversation/messages/prepend"
}

export enum MessageStatus {
    SENDING = 0,
    SENT = 1,
    DELIVERED = 2,
    SEEN = 3,
    ACCEPTED = 4,
    CANCELLED = 6,
    PROGRESS = 7,
    COMPLETED = 8,
    DECLINED = 9
}

interface IAdd {
    type: typeof ADD;
    payload: IConversation;
}

export interface IFetchAll {
    type: typeof FETCH_ALL;
    payload: IConversation[];
}

export interface IFetch {
    type: typeof FETCH;
    payload: IConversation;
}

export interface IRemove {
    type: typeof Types.REMOVE;
    payload: IConversation;
}
export interface IUpdateState {
    type: Types.UPDATE_STATE,
    payload: Partial<IConversationState>;
}

export interface IUpdate {
    type: typeof UPDATE;
    payload: Partial<IConversation>;
}

export interface IAddMessage {
    type: typeof ADD_MESSAGE;
    payload: IMessage;
}

export interface IRemoveMessage {
    type: typeof Types.REMOVE_MESSAGE;
    payload: IMessage;
}

export interface IUpdateMessage {
    type: Types.UPDATE_MESSAGE;
    payload: Partial<IMessage>;
}

export interface IUpdateMessageKey {
    type: Types.UPDATE_MESSAGE_KEY;
    payload: Partial<IMessage>;
}

export interface IUpdateUser {
    type: Types.UPDATE_USER;
    payload: Partial<IUser>;
}
export type MessageTypes = "message" | "info" | "image" | "file" | "call";
export interface IParentMessage {
    _id: string;
    text: string;
}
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
    error?: string;
    sender?: Sender;
    receiver?: Receiver;
    transferrate?: number;
}

export interface IConversation {
    _id: string;
    isGroup: boolean;
    isPublic: boolean;
    name?: string;
    code?: string;
    userId?: string;
    isFetched: boolean;
    isFetching: boolean;
    messages: IMessage[];
    user?: IUser;
    typing: string | false;
    createdAt: Date;
    updatedAt: Date;
    reply?: IParentMessage;
    unreads?: string[];
}

export interface IConversationState {
    isLoading: boolean;
    isFetched: boolean;
    active?: string;
    data: IConversation[];
}
interface ISetActive {
    type: Types.SET_ACTIVE;
    payload?: string;
}

interface IRemoveMessages {
    type: Types.REMOVE_MESSAGES;
    conversationId: string;
    payload: string[];
}

interface IPrependMessages {
    type: Types.PREPEND_MESSAGES,
    conversationId: string;
    payload: IMessage[];
}
export type ConversationActionTypes = IAdd
    | IPrependMessages
    | IRemove | IUpdate
    | IAddMessage | IRemoveMessage | IRemoveMessages
    | IFetchAll
    | IFetch
    | IUpdateUser
    | IUpdateMessageKey
    | ISetActive
    | IUpdateState
    | IUpdateMessage;
