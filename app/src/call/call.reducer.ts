import { type ICallState, type CallAction, Types, CallStatus } from "./types";

const defaultState: ICallState = {
    active: false,
    status: CallStatus.CONNECTING,
    type: "incoming",
    duration: 0,
};

export default function callReducer(state = defaultState, action: CallAction): ICallState {
    switch (action.type) {
        case Types.SET:
            return {
                ...state,
                ...action.payload,
            };

        case Types.STATUS:
            return { ...state, status: action.payload };

        default:
            return state;
    }
}
