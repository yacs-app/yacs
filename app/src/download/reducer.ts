import { IDownloadState, DownloadActionTypes, Types } from "./type";
import Axios from "axios";

const defaultState: IDownloadState = [];

export default function downloadReducer(state = defaultState, action: DownloadActionTypes): IDownloadState {
    switch (action.type) {
        case Types.ADD:
            return [...state, action.payload];
        case Types.REMOVE:
            return state.filter((d) => d.id !== action.payload.id);
        case Types.UPDATE:
            return state.map((d) => {
                if (d.id === action.payload.id) {
                    return { ...d, ...action.payload };
                }
                return d;
            });
        default:
            return state;
    }
}
