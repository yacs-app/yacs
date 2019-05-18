import { IConversationState, ConversationActionTypes, ADD, REMOVE, FETCH, ADD_MESSAGE } from "./types";

const defaultState: IConversationState = {
    isLoading: true,
    isFetched: false,
    data: []
};

export default (state = defaultState, action: ConversationActionTypes): IConversationState => {
    switch (action.type) {
        case FETCH:
            return { ...state, data: action.payload, isFetched: true };
        case ADD:
            return { ...state, data: state.data.concat(action.payload) };
        case REMOVE:
            return { ...state, data: state.data.filter((c) => c._id !== action.payload._id) };
        case ADD_MESSAGE:
        return {
            ...state,
            data: state.data.map((conv) => {
                    console.log(conv, action.payload);
                    if (conv._id === action.payload.conversation_id) {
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
