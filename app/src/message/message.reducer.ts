import { IMessage, IMessageState, MessageActions } from "./message.interface";
import { Types } from "./types";

const PER_PAGE = 15;
const MAX_IN_PAGE = PER_PAGE * 2;

const defaultState: IMessageState = {};

export default function message(state: IMessageState = defaultState, action: MessageActions): IMessageState {
    switch (action.type) {
        case Types.ADD: {
            return add(state, action.payload);
        }
        case Types.PREPEND:
            return { ...state, [action.conversationId]: [...action.payload, ...state[action.conversationId]] };
        case Types.REMOVE:
            return remove(state, action.payload);
        case Types.REMOVE_ALL:
            return removeAll(state, action.conversationId, action.payload);
        case Types.UPDATE:
            return update(state, action.payload);
        case Types.UPDATE_KEY:
            return updateKey(state, action.payload);
        case Types.SET:
            return { ...state, [action.conversationId]: action.payload };
        default:
            return state;
    }
}

function add(state: IMessageState, message: IMessage): IMessageState {
    if (!(message.conversationId in state)) {
        state[message.conversationId] = [message];
        return state;
    }
    return { ...state, [message.conversationId]: [message, ...state[message.conversationId]] };
}

function remove(state: IMessageState, message: IMessage): IMessageState {
    if (!(message.conversationId in state)) {
        return state;
    }
    const messages = state[message.conversationId];
    return { ...state, [message.conversationId!]: messages.filter((x) => x._id !== message._id) };
}

function removeAll(state: IMessageState, conversationId: string, message: string[]): IMessageState {
    if (!(conversationId in state)) {
        return state;
    }
    const messages = state[conversationId];
    return { ...state, [conversationId!]: messages.filter((x) => !message.includes(x._id!)) };
}

function update(state: IMessageState, message: Partial<IMessage>): IMessageState {
    if (!(message.conversationId! in state)) {
        return state;
    }
    const messages = state[message.conversationId!];
    return { ...state, [message.conversationId!]: messages.map((x) => (x._id === message._id ? { ...x, ...message } : x)) };
}

function updateKey(state: IMessageState, message: Partial<IMessage>): IMessageState {
    if (!(message.conversationId! in state)) {
        return state;
    }
    const messages = state[message.conversationId!];
    return {
        ...state,
        [message.conversationId!]: messages.map((x) => (x.key === message.key ? { ...x, ...message } : x)),
    };
}
