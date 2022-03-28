import { IMessage, IParentMessage } from "../message/message.interface";
import type { IUser } from "../user/types";

export const ADD = "@@conversation/add";
export const FETCH_ALL = "@@conversation/fetch/all";
export const FETCH = "@@conversation/fetch";
export const UPDATE = "@@conversation/update";

export const ONLINE_STATUS = "@@conversation/user/online-status";

export enum Types {
    UPDATE_STATE = "@@conversation/state/update",
    UPDATE_OR_APPEND = "@@conversation/update-or-add",
    SET_ACTIVE = "@@conversation/active",
    UPDATE_USER = "@@conversation/user/update",
    REMOVE = "@@conversation/remove",
    SORT = "c/s",
    UPDATE_SORT = "conversation/update_sort",
}
interface IAdd {
    type: typeof ADD;
    payload: IConversation;
}
interface ISort {
    type: Types.SORT;
    payload: string;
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
    type: Types.UPDATE_STATE;
    payload: Partial<IConversationState>;
}

export interface IUpdate {
    type: typeof UPDATE;
    payload: Partial<IConversation>;
}
export interface IUpdateSort {
    type: Types.UPDATE_SORT;
    payload: Partial<IConversation>;
}

export interface IUpdateUser {
    type: Types.UPDATE_USER;
    payload: Partial<IUser>;
}

export interface IUpdateOrAppend {
    type: Types.UPDATE_OR_APPEND;
    payload: IConversation[];
}

export interface IConversation {
    _id: string;
    isGroup: boolean;
    isPublic: boolean;
    name?: string;
    code?: string;
    userId?: string;
    isFetched?: boolean;
    isFetching?: boolean;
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

export type ConversationActionTypes =
    | IAdd
    | IRemove
    | IUpdate
    | IFetchAll
    | IFetch
    | IUpdateUser
    | ISetActive
    | IUpdateState
    | ISort
    | IUpdateSort
    | IUpdateOrAppend;
