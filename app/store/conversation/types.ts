import { UserInterface } from "../user/types";

export const ADD = "@@conversation/add";
export const REMOVE = "@@conversation/remove";
export const UPDATE = "@@conversation/update";

export const ADD_MESSAGE = "@@conversation/message/add";
export const UPDATE_MESSAGE = "@@conversation/message/update";
export const REMOVE_MESSAGE = "@@conversation/message/remove";

interface AddInterface {
    type: typeof ADD;
    payload: ConversationInterface;
}

interface RemoveInterface {
    type: typeof REMOVE;
    payload: ConversationInterface;
}

interface UpdateInterface {
    type: typeof UPDATE;
    payload: ConversationInterface;
}

interface AddMessageInterface {
    type: typeof ADD_MESSAGE;
    payload: MessageInterface;
}

interface RemoveMessageInterface {
    type: typeof REMOVE_MESSAGE;
    payload: MessageInterface;
}

interface UpdateMessageInterface {
    type: typeof UPDATE_MESSAGE;
    payload: MessageInterface;
}

export interface MessageInterface {
    _id: string;
    text: string;
}

export interface ConversationInterface {
    _id: string;
    messages: MessageInterface[];
    user: UserInterface;
}

export interface ConversationStateInterface {
    isLoading: boolean;
    data: ConversationInterface[];
}

export type ConversationActionTypes = AddInterface | RemoveInterface | UpdateInterface | AddMessageInterface | RemoveMessageInterface | UpdateMessageInterface;
