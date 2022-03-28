import { IConversationState, ConversationActionTypes, ADD, FETCH_ALL, IConversation, FETCH, UPDATE, Types } from "./types";
import arrayMove from "array-move";
import { updateMessages } from "./refresh";
import { updateSeen } from "../message/message.action";
import store from "../store";

const PER_PAGE = 15;
const MAX_IN_PAGE = PER_PAGE * 2;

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
            return state;
        }
        case Types.UPDATE_SORT: {
            const index = state.data.findIndex((x) => x._id === action.payload._id);
            if (index === -1) {
                return state;
            }
            const c = state.data[index];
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
            c.user = { ...c.user, ...(action.payload as any) };
            state.data[index] = { ...c };
            return state;
        }
        // case Types.UPDATE_OR_APPEND:
        //     return updateOrAppend(state, action.payload);
        case Types.SORT: {
            if (state.data[0]._id === action.payload) {
                return state;
            }
            const newIndex = state.data.findIndex((x) => x._id === action.payload);
            if (newIndex === -1) {
                return state;
            }
            return {
                ...state,
                data: arrayMove(state.data, newIndex, 0),
            };
        }

        default:
            return state;
    }
};

function updateOrAppend(state: IConversationState, payload: IConversation[]) {
    const newConversations: IConversation[] = [];
    let actionConversation: IConversation | null = null;
    for (const conversation of state.data) {
        const existing = payload.find((x) => x._id === conversation._id);
        if (!existing) {
            newConversations.push(conversation);
            continue;
        }
        if (existing._id === state.active) {
            actionConversation = conversation;
        }
    }
    if (actionConversation) {
        updateMessages(actionConversation);
        for (const conversation of payload) {
            if (conversation._id === actionConversation._id) {
                conversation.isFetched = true;
                conversation.messages = actionConversation.messages;
                setTimeout(() => {
                    store.dispatch(updateSeen(conversation) as any);
                }, 100);
            }
        }
    }
    return { ...state, data: [...payload, ...newConversations] };
}
