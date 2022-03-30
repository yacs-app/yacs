import { IConversationState, ConversationActionTypes, ADD, FETCH_ALL, IConversation, FETCH, UPDATE, Types } from "./types";
import arrayMove from "array-move";

const defaultState: IConversationState = {
    isLoading: true,
    isFetched: false,
    data: [],
};

export default (state = defaultState, action: ConversationActionTypes): IConversationState => {
    switch (action.type) {
        case Types.UPDATE_STATE:
            return { ...state, ...action.payload };
        case Types.SET_ACTIVE:
            return { ...state, active: action.payload };
        case FETCH_ALL:
            return { ...state, data: action.payload, isFetched: true };
        case FETCH: {
            const index = state.data.findIndex((x) => x._id === action.payload._id);
            if (index === -1) {
                return { ...state, data: [action.payload].concat(state.data) };
            }
            const c = state.data[index];
            state.data[index] = { ...c, ...action.payload };
            return state;
        }
        case ADD:
            return { ...state, data: [action.payload, ...state.data] };
        case Types.REMOVE:
            return { ...state, data: state.data.filter((c) => c._id !== action.payload._id) };
        case UPDATE: {
            const index = state.data.findIndex((x) => x._id === action.payload._id);
            if (index === -1) {
                return state;
            }
            const c = state.data[index];
            state.data[index] = { ...c, ...action.payload };
            return { ...state };
        }
        case Types.NEW_MESSAGE: {
            const index = state.data.findIndex((x) => x._id === action.payload._id);
            if (index === -1) {
                return {
                    ...state,
                    data: [
                        { ...action.payload, unreads: action.payload.messages!.map((x) => x._id!) } as IConversation,
                        ...state.data,
                    ],
                };
            }
            const c = state.data[index];
            const newConversation = { ...c, ...action.payload };
            if (action.isUnread) {
                newConversation.unreads = [...newConversation.unreads, ...action.payload.messages!.map((x) => x._id!)];
            }
            state.data[index] = { ...c, ...action.payload };
            if (index !== 0) {
                return {
                    ...state,
                    data: arrayMove(state.data, index, 0),
                };
            }
            return state;
        }
        case Types.UPDATE_USER: {
            const index = state.data.findIndex((x) => action.payload._id);
            if (index === -1) {
                return state;
            }
            const c = state.data[index];
            c.user = { ...c.user, ...action.payload } as any;
            state.data[index] = { ...c };
            return state;
        }
        case Types.PREPEND:
            return { ...state, data: [...action.payload, ...state.data] };
        default:
            return state;
    }
};
