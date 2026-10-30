import { objectId } from "@yacs/utils/mongodb";
import { Types, type INotification, type IAdd } from "./types";
import toneFile from "./assets/notification-sound.mp3";
import * as device from "../device";

const tone = new Audio(toneFile);
export function add(payload: Omit<INotification, "id" | "createdAt">): IAdd {
  if (device.isMobile() && !document.hidden) {
    tone.play();
  }
  return {
    type: Types.ADD,
    payload: {
      ...payload,
      id: objectId(),
      createdAt: new Date(),
    },
  };
}

export function remove(payload: INotification) {
  return { type: Types.REMOVE, payload };
}
export function clear() {
  return { type: Types.CLEAR };
}

export function clearByRef(id: string) {
  return { type: Types.CLEAR_REF, payload: id };
}
