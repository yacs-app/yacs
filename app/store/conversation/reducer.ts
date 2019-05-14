import { ConversationStateInterface, ConversationActionTypes, ADD, REMOVE } from "./types";
import fakeConversation from "../../data/conversation";

const defaultState: ConversationStateInterface = {
    isLoading: true,
    data: fakeConversation
}

export default (state = defaultState, action: ConversationActionTypes): ConversationStateInterface => {
    switch(action.type) {
        case ADD:
            return { ...state, data: state.data.concat(action.payload) };
        case REMOVE:
            return { ...state, data: state.data.filter(c => c._id !== action.payload._id) }
        default:
            return state;
    }
}
