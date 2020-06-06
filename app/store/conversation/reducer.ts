import { IConversationState,
    ConversationActionTypes,
    ADD,
    FETCH_ALL,
    ADD_MESSAGE,
    IConversation,
    FETCH,
    UPDATE,
    Types
} from "./types";
import arrayMove from "array-move";
import * as device from "../../device";

const defaultState: IConversationState = {
    isLoading: true,
    isFetched: false,
    data: []
};

export default (state = defaultState, action: ConversationActionTypes): IConversationState => {
    switch (action.type) {
        case Types.UPDATE_STATE:
            return { ...state, ...action.payload };
        case Types.SET_ACTIVE:
            return { ...state, active: action.payload };
            
        case FETCH_ALL:
            return { ...state, data: action.payload, isFetched: true };

        case FETCH:
            let isUpdated = false;
            const convData = state.data.map((c: IConversation) => {
                if (c._id === action.payload._id) {
                    isUpdated = true;
                    return { ...c, ...action.payload, isFetched: true };
                }
                return c;
            });
            if (isUpdated) {
                return { ...state, data: convData };
            }
            return { ...state, data: [ action.payload ].concat(state.data) };

        case ADD:
            return { ...state, data: [ action.payload, ...state.data ] };
        case Types.PREPEND_MESSAGES:
            return {
                ...state, data: state.data.map(c => {
                    if (c._id !== action.conversationId) {
                        return c;
                    }
                    return { ...c, messages: [ ...c.messages, ...action.payload ] }
                })
            }

        case Types.REMOVE:
            return { ...state, data: state.data.filter((c) => c._id !== action.payload._id) };

        case UPDATE:
            return { ...state, data: state.data.map((c) => c._id === action.payload._id ? { ...c, ...action.payload } : c) };

        case ADD_MESSAGE: {
            let index = 0;
            const conversations = state.data.map((conv, i) => {
                if (conv._id === action.payload.conversationId) {
                    index = i;
                    conv.messages.unshift(action.payload);
                    if (( state.active !== action.payload.conversationId || device.isVisible() ) && !action.payload.isAuthor) {
                        conv.unreads?.push(action.payload._id!);
                    }
                    return {...conv, updatedAt: new Date() };
                }
                return conv;
            });

            if (index === 0) {
                return { ...state, data: conversations };
            }
            return { ...state, data: arrayMove(conversations, index, 0) };
        }
        case Types.UPDATE_MESSAGE_KEY: {
            const conversation = state.data.find(c => c._id === action.payload.conversationId);
            if (!conversation) {
                return state;
            }
            conversation.updatedAt = new Date
            conversation.messages = conversation.messages.map( m => m.key === action.payload.key ? ({ ...m, ...action.payload }) : m);
            return { ...state };
        }
        
        case Types.UPDATE_MESSAGE: {
            const conversation = state.data.find(c => c._id === action.payload.conversationId);
            if (!conversation) {
                return state;
            }
            conversation.updatedAt = new Date
            conversation.messages = conversation.messages.map(m => m._id === action.payload._id ? ({ ...m, ...action.payload }) : m);
            return { ...state };
        }
        
        case Types.REMOVE_MESSAGES: {
            const conversation = state.data.find(c => c._id === action.conversationId);
            if (!conversation) {
                return state;
            }
            conversation.messages = conversation.messages.filter(m => !action.payload.includes(m._id!));
            return { ...state };
        }

        case Types.UPDATE_USER:
            const data = state.data.map(conversation => {
                if (conversation.user?._id === action.payload._id) {
                    return { ...conversation, user: { ...conversation.user, ...(action.payload as any) }};
                }
                return conversation
            })
            return { ...state, data };
        default:
            return state;
    }
};
