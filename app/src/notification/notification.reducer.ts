import { AppState } from "../store";
import { NotificationState, NotificationActionTypes, Types } from "./types";

export default (state: NotificationState = [], action: NotificationActionTypes): NotificationState => {
    switch (action.type) {
        case Types.ADD:
            return [action.payload, ...state];
        case Types.CLEAR:
            return [];
        case Types.REMOVE:
            return state.filter((n) => n.id !== action.payload.id);
        case Types.CLEAR_REF:
            return state.filter((n) => n.ref !== action.payload);
        default:
            return state;
    }
};
