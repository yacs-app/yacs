import { IConversationState,
    ConversationActionTypes,
    ADD,
    REMOVE,
    FETCH_ALL,
    ADD_MESSAGE,
    IConversation,
    FETCH,
    UPDATE
} from "./types";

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
            console.log('adding', action.payload);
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
        default:
            return state;
    }
};
