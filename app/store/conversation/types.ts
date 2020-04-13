import { IUser } from "../user/types";

export const ADD = "@@conversation/add";
export const FETCH_ALL = "@@conversation/fetch/all";
export const FETCH = "@@conversation/fetch";
export const REMOVE = "@@conversation/remove";
export const UPDATE = "@@conversation/update";

export const ADD_MESSAGE = "@@conversation/message/add";
export const UPDATE_MESSAGE = "@@conversation/message/update";
export const REMOVE_MESSAGE = "@@conversation/message/remove";
export const ONLINE_STATUS = "@@conversation/user/online-status";

export enum Types {
    UPDATE_USER = "@@conversation/user/update",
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
    type: typeof REMOVE;
    payload: IConversation;
}

export interface IUpdate {
    type: typeof UPDATE;
    payload: IConversation;
}

export interface IAddMessage {
    type: typeof ADD_MESSAGE;
    payload: IMessage;
}

export interface IRemoveMessage {
    type: typeof REMOVE_MESSAGE;
    payload: IMessage;
}

export interface IUpdateMessage {
    type: typeof UPDATE_MESSAGE;
    payload: IMessage;
}

export interface IUpdateUser {
    type: Types.UPDATE_USER;
    payload: Partial<IUser>;
}

export interface IMessage {
    key: string;
    _id?: string;
    text: string;
    conversationId: string;
    isAuthor: boolean;
    sending?: boolean;
    type: string;
    createdAt: Date
}

export interface IConversation {
    _id: string;
    isFetched: boolean;
    messages: IMessage[];
    user?: IUser;
    isTyping: boolean;
}

export interface IConversationState {
    isLoading: boolean;
    isFetched: boolean;
    data: IConversation[];
}

export type ConversationActionTypes = IAdd
    | IRemove | IUpdate
    | IAddMessage | IRemoveMessage
    | IFetchAll
    | IFetch
    | IUpdateUser
    | IUpdateMessage;
