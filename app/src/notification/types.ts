import type { Moment } from "moment";

export enum Types {
    ADD = "@@notifications/add",
    REMOVE = "@@notification/remove",
    CLEAR = "@@notification/clear",
    CLEAR_REF = "@@notification/clearref",
}
export interface INotification {
    id: string;
    title: string;
    body?: string;
    uri?: string;
    ref?: any;
    createdAt: Moment;
}

export interface IAdd {
    type: Types.ADD;
    payload: INotification;
}

interface IRemove {
    type: Types.REMOVE;
    payload: INotification;
}
interface IClear {
    type: Types.CLEAR;
}

interface IClearRef {
    type: Types.CLEAR_REF;
    payload: string;
}
export type NotificationState = INotification[];
export type NotificationActionTypes = IAdd | IRemove | IClear | IClearRef;
