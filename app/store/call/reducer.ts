import {
    ICallState, CallAction, Types, CallStatus
} from "./types";

const defaultState: ICallState = {
    active: false,
    status: CallStatus.PENDING,
    type: "incoming"
};

export default function callReducer(state = defaultState, action: CallAction): ICallState {
    switch (action.type) {
    case Types.ACTIVE:
        if (!action.payload) {
            return {
                ...state, active: false, conversationId: undefined, messageId: undefined
            };
        }
        return {
            ...state, active: true, conversationId: action.payload.conversationId, messageId: action.payload.messageId
        };

    case Types.CONNECT:
        return { ...state, status: CallStatus.CONNECTED };

    default:
        return state;
    }
}
