import { Types, INotification, IAdd } from "./types";
import moment from "moment";

export const add = (payload: Omit<INotification, "id" | "createdAt">): IAdd => ({
	type: Types.ADD, payload: {
		...payload,
		id: (new Date()).getTime().toString(),
		createdAt: moment()
	},
});

export const remove = (payload: INotification) => ({type: Types.REMOVE, payload })
export const clear = () => ({ type: Types.CLEAR })

export const clearByRef = (id: string) => ({ type: Types.CLEAR_REF, payload: id });