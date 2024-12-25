import type { IMessage, IParentMessage } from "../message/message.interface";
import type { IUser } from "../user/types";

export enum Types {
    FETCH_ALL = "@@conversation/fetch/all",
    FETCH = "@@conversation/fetch",
    ONLINE_STATUS = "@@conversation/user/online-status",
    ADD = "@@conversation/add",
    UPDATE_STATE = "@@conversation/state/update",
    SET_ACTIVE = "@@conversation/active",
    UPDATE_USER = "@@conversation/user/update",
    REMOVE = "@@conversation/remove",
    SORT = "c/s",
    NEW_MESSAGE = "conversation/new-message",
    PREPEND = "conversation/prepend",
    UPDATE = "@@conversation/update",
    ADD_OR_UPDATE = "@@conversation/add-or-update",
}
interface IAdd {
    type: Types.ADD;
    payload: IConversation;
}

interface IAddOrUpdate {
    type: Types.ADD_OR_UPDATE;
    payload: IConversation;
}
export interface IFetchAll {
    type: Types.FETCH_ALL;
    payload: IConversation[];
}

export interface IFetch {
    type: Types.FETCH;
    payload: IConversation;
}

export interface IRemove {
    type: Types.REMOVE;
    payload: IConversation;
}
export interface IUpdateState {
    type: Types.UPDATE_STATE;
    payload: Partial<IConversationState>;
}

export interface IUpdate {
    type: Types.UPDATE;
    payload: Partial<IConversation>;
}
export interface INewMessage {
    type: Types.NEW_MESSAGE;
    payload: AtLeast<IConversation, "_id" | "messages">;
    isUnread?: boolean;
}

export interface IUpdateUser {
    type: Types.UPDATE_USER;
    payload: AtLeast<IUser, "_id">;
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
    unreads: string[];
}

interface IPrepend {
    type: Types.PREPEND;
    payload: IConversation[];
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
    | IPrepend
    | ISetActive
    | IUpdateState
    | IAddOrUpdate
    | INewMessage;
