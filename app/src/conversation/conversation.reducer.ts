/* eslint-disable no-unused-expressions */
import { IConversationState, ConversationActionTypes, ADD, FETCH_ALL, ADD_MESSAGE, IConversation, FETCH, UPDATE, Types, IMessage } from "./types";
import arrayMove from "array-move";
import * as device from "../device";
import { updateMessages } from "./refresh";
import { updateSeen } from "./conversation.action";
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
            return { ...state, data: [action.payload].concat(state.data) };
        }

        case ADD:
            return { ...state, data: [action.payload, ...state.data] };

        case Types.PREPEND_MESSAGES:
            return {
                ...state,
                data: state.data.map((c) => {
                    if (c._id !== action.conversationId) {
                        return c;
                    }
                    return { ...c, messages: [...c.messages, ...action.payload] };
                }),
            };

        case Types.REMOVE:
            return { ...state, data: state.data.filter((c) => c._id !== action.payload._id) };

        case UPDATE:
            return {
                ...state,
                data: state.data.map((c) => (c._id === action.payload._id ? { ...c, ...action.payload } : c)),
            };

        case ADD_MESSAGE: {
            let index = 0;
            const conversations = state.data.map((conv, i) => {
                if (conv._id === action.payload.conversationId) {
                    index = i;
                    conv.messages = addNewMessage(conv.messages, action.payload);
                    if ((state.active !== action.payload.conversationId || !device.isVisible()) && !action.payload.isAuthor && action.payload.type !== "call") {
                        conv.unreads?.push(action.payload._id!);
                    }
                    return { ...conv, updatedAt: new Date() };
                }
                return conv;
            });

            if (index === 0) {
                return { ...state, data: conversations };
            }
            return { ...state, data: arrayMove(conversations, index, 0) };
        }
        case Types.UPDATE_MESSAGE_KEY: {
            const conversation = state.data.find((c) => c._id === action.payload.conversationId);
            if (!conversation) {
                return state;
            }
            conversation.updatedAt = new Date();
            conversation.messages = conversation.messages.map((m) => (m.key === action.payload.key ? { ...m, ...action.payload } : m));
            return { ...state };
        }

        case Types.UPDATE_MESSAGE: {
            const conversation = state.data.find((c) => c._id === action.payload.conversationId);
            if (!conversation) {
                return state;
            }
            conversation.updatedAt = new Date();
            conversation.messages = conversation.messages.map((m) => (m._id === action.payload._id ? { ...m, ...action.payload } : m));
            return { ...state };
        }

        case Types.REMOVE_MESSAGES: {
            const conversation = state.data.find((c) => c._id === action.conversationId);
            if (!conversation) {
                return state;
            }
            conversation.messages = conversation.messages.filter((m) => !action.payload.includes(m._id!));
            return { ...state };
        }

        case Types.UPDATE_USER: {
            const data = state.data.map((conversation) => {
                if (conversation.user?._id === action.payload._id) {
                    return { ...conversation, user: { ...conversation.user, ...(action.payload as any) } };
                }
                return conversation;
            });
            return { ...state, data };
        }

        case Types.UPDATE_OR_APPEND:
            return updateOrAppend(state, action.payload);
        case Types.UPDATE_OR_APPEND_MESSAGES:
            return appendMessages(state, action.payload.conversation, action.payload.messages);
        default:
            return state;
    }
};

function addNewMessage(messages: IMessage[], message: IMessage) {
    if (messages.length > MAX_IN_PAGE) {
        return [message, ...messages.splice(0, PER_PAGE)];
    }
    return [message, ...messages];
}

function appendMessages(state: IConversationState, conversationId: string, messages: IMessage[]) {
    const conversations = state.data.map((conversation) => {
        if (conversation._id === conversationId) {
            conversation.messages = [...messages, ...conversation.messages];
        }
        return conversation;
    });
    return { ...state, data: conversations };
}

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
