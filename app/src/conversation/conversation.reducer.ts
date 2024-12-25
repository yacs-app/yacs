import {
    type IConversationState,
    type ConversationActionTypes,
    ADD,
    FETCH_ALL,
    type IConversation,
    FETCH,
    UPDATE,
    Types,
} from "./types";
import { arrayMoveImmutable as arrayMove } from "array-move";
import type { IUser } from "src/user/types";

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
            return load(state, action.payload);
        }
        case ADD: {
            return add(state, action.payload);
        }
        case Types.ADD_OR_UPDATE: {
            return addOrUpdate(state, action.payload);
        }
        case Types.REMOVE:
            return { ...state, data: state.data.filter((c) => c._id !== action.payload._id) };
        case UPDATE: {
            return update(state, action.payload);
        }
        case Types.NEW_MESSAGE: {
            return addMessage(state, action.payload, action.isUnread);
        }
        case Types.UPDATE_USER: {
            return updateUser(state, action.payload);
        }
        case Types.PREPEND:
            return { ...state, data: prepend(state.data, action.payload) };
        default:
            return state;
    }
};

function load(state: IConversationState, conversation: IConversation) {
    const index = state.data.findIndex((x) => x._id === conversation._id);
    if (index === -1) {
        return { ...state, data: [conversation].concat(state.data) };
    }
    const c = state.data[index];
    state.data[index] = { ...c, ...conversation };
    return state;
}

function add(state: IConversationState, conversation: IConversation) {
    if (state.data.find((x) => x._id === conversation._id)) {
        // do not add if exists
        return state;
    }
    return { ...state, data: [conversation, ...state.data] };
}

function addOrUpdate(state: IConversationState, conversation: IConversation) {
    let isUpdated = false;
    const newState = {
        ...state,
        data: state.data.map((x) => {
            if (x._id === conversation._id) {
                isUpdated = true;
                return { ...x, ...conversation };
            }
            return x;
        }),
    };
    if (isUpdated) {
        return newState;
    }
    return {
        ...state,
        data: [conversation, ...state.data],
    };
}

function update(state: IConversationState, conversation: Partial<IConversation>) {
    const index = state.data.findIndex((x) => x._id === conversation._id);
    if (index === -1) {
        return state;
    }
    const c = state.data[index];
    state.data[index] = { ...c, ...conversation };
    return { ...state };
}

function addMessage(state: IConversationState, conversation: AtLeast<IConversation, "_id" | "messages">, isUnread?: boolean) {
    const index = state.data.findIndex((x) => x._id === conversation._id);
    if (index === -1) {
        return {
            ...state,
            data: [{ ...conversation, unreads: conversation.messages!.map((x) => x._id!) } as IConversation, ...state.data],
        };
    }
    const c = state.data[index];
    const newConversation = { ...c, ...conversation };
    if (isUnread) {
        newConversation.unreads = [...newConversation.unreads, ...conversation.messages!.map((x) => x._id!)];
    }
    state.data[index] = newConversation;
    if (index !== 0) {
        return {
            ...state,
            data: arrayMove(state.data, index, 0),
        };
    }
    return state;
}

function updateUser(state: IConversationState, user: AtLeast<IUser, "_id">) {
    const index = state.data.findIndex(() => user._id);
    if (index === -1) {
        return state;
    }
    const c = state.data[index];
    c.user = { ...c.user, ...user } as any;
    return { ...state };
}

function prepend(list: IConversation[], upcoming: IConversation[]) {
    const existingKeys = new Map<string, number>();
    list.forEach((x, i) => existingKeys.set(x._id, i));
    upcoming.forEach((x) => {
        if (existingKeys.has(x._id)) {
            delete list[existingKeys.get(x._id)!];
        }
    });
    return [...upcoming, ...list.filter(Boolean)];
}
