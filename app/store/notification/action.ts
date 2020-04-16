import { Types, INotification } from "./types";

export const add = (payload: Omit<INotification, "id">) => ({
	type: Types.ADD, payload: {...payload, id: (new Date()).getTime().toString()}
})
export const remove = (payload: INotification) => ({type: Types.REMOVE, payload })
export const clear = () => ({type: Types.CLEAR })
