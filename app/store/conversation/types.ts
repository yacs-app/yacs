import { IUser } from "../user/types";

export const ADD = "@@conversation/add";
export const FETCH = "@@conversation/fetch";
export const REMOVE = "@@conversation/remove";
export const UPDATE = "@@conversation/update";

export const ADD_MESSAGE = "@@conversation/message/add";
export const UPDATE_MESSAGE = "@@conversation/message/update";
export const REMOVE_MESSAGE = "@@conversation/message/remove";

interface IAdd {
    type: typeof ADD;
    payload: IConversation;
}

interface IFetch {
    type: typeof FETCH;
    payload: IConversation[];
}

interface IRemove {
    type: typeof REMOVE;
    payload: IConversation;
}

interface IUpdate {
    type: typeof UPDATE;
    payload: IConversation;
}

interface IAddMessage {
    type: typeof ADD_MESSAGE;
    payload: IMessage;
}

interface IRemoveMessage {
    type: typeof REMOVE_MESSAGE;
    payload: IMessage;
}

interface IUpdateMessage {
    type: typeof UPDATE_MESSAGE;
    payload: IMessage;
}

export interface IMessage {
    _id: string;
    text: string;
    conversation_id: string;
    isAuthor: boolean;
}

export interface IConversation {
    _id: string;
    messages: IMessage[];
    user: IUser;
}

export interface IConversationState {
    isLoading: boolean;
    isFetched: boolean;
    data: IConversation[];
}

export type ConversationActionTypes = IAdd
    | IRemove | IUpdate
    | IAddMessage | IRemoveMessage
    | IFetch
    | IUpdateMessage;
