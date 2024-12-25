import moment from "moment";
import { Types, type INotification, type IAdd } from "./types";
import toneFile from "./assets/notification-sound.mp3";
import * as device from "../device";

const tone = new Audio(toneFile);
export const add = (payload: Omit<INotification, "id" | "createdAt">): IAdd => {
    if (device.isMobile() && !document.hidden) {
        tone.play();
    }
    return {
        type: Types.ADD,
        payload: {
            ...payload,
            id: new Date().getTime().toString(),
            createdAt: moment(),
        },
    };
};

export const remove = (payload: INotification) => ({ type: Types.REMOVE, payload });
export const clear = () => ({ type: Types.CLEAR });

export const clearByRef = (id: string) => ({ type: Types.CLEAR_REF, payload: id });
