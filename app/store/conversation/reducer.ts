import { IConversationState,
    ConversationActionTypes,
    ADD,
    REMOVE,
    FETCH_ALL,
    ADD_MESSAGE,
    IConversation,
    FETCH,
    UPDATE,
    ONLINE_STATUS,
    UPDATE_MESSAGE
} from "./types";

import moment from "moment";

const defaultState: IConversationState = {
    isLoading: true,
    isFetched: false,
    data: []
};

export default (state = defaultState, action: ConversationActionTypes): IConversationState => {
    switch (action.type) {
        case FETCH_ALL:
            return { ...state, data: action.payload, isFetched: true };

        case FETCH:
            let isUpdated = false;
            const convData = state.data.map((c: IConversation) => {
                if (c._id === action.payload._id) {
                    isUpdated = true;
                    return { ...action.payload, isFetched: true };
                }
                return c;
            });
            if (isUpdated) {
                return { ...state, data: convData };
            }
            return { ...state, data: [ action.payload ].concat(state.data) };

        case ADD:
            return { ...state, data: state.data.concat(action.payload) };

        case REMOVE:
            return { ...state, data: state.data.filter((c) => c._id !== action.payload._id) };

        case UPDATE:
            return { ...state, data: state.data.map((c) => c._id === action.payload._id ? { ...c, ...action.payload } : c) };

        case ADD_MESSAGE:
            return {
                ...state,
                data: state.data.map((conv) => {
                    if (conv._id === action.payload.conversationId) {
                        conv.messages.unshift(action.payload);
                        return conv;
                    }
                    return conv;
                })
            };
            
        case UPDATE_MESSAGE: {
            const conversation = state.data.find(c => c._id === action.payload.conversationId);
            if (!conversation) {
                return state;
            }
            conversation.messages = conversation.messages.map(m => m.key === action.payload.key ? ({ ...m, ...action.payload }) : m);
            return { ...state };
        }

        case ONLINE_STATUS:
            let conversation = state.data;
            return {
                ...state, data: conversation.map((c) => {
                    if (c.user && c.user._id === action.payload._id) {
                        c.user.lastSeen = new Date;
                        c.user.isOnline = action.payload.isOnline;
                    }
                    return c;
                })
            }
        default:
            return state;
    }
};
