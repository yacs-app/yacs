export enum Types {
	ADD = "@@notifications/add",
	REMOVE = "@@notification/remove",
	CLEAR = "@@notification/clear"
}
export interface INotification {
	id: string;
	title: string;
	body?: string;
	uri?: string;
	ref?: any;
}

interface IAdd {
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
export type NotificationState = INotification[];
export type NotificationActionTypes = IAdd | IRemove | IClear;
