import Axios from "axios";
import store from "./store";
import qs from "querystring";
import { IConversation, IMessage, Types } from "./store/conversation/types";
import * as conversationService from "./services/conversation";
import * as messageService from "./services/message";

export async function updateConversation() {
    const { conversation } = store.getState();
    const lastConversation = conversation.data?.[0];
    if (!lastConversation) {
        return;
    }
    // eslint-disable-next-line max-len
    const after = getDateJson(lastConversation.updatedAt);
    const conversations = await conversationService.fetchAll({ after });
    if (conversations.length === 0) {
        return;
    }
    store.dispatch({
        type: Types.UPDATE_OR_APPEND,
        payload: conversations
    });
}

export async function updateMessages(conversation: IConversation) {
    if (conversation.messages.length === 0) {
        return;
    }
    const lastMessage = conversation.messages[0];
    const after = getDateJson(lastMessage.createdAt);
    const data = await messageService.fetchAll(conversation._id, { after });
    if (!data.length) {
        return;
    }
    store.dispatch({
        type: Types.UPDATE_OR_APPEND_MESSAGES,
        payload: {
            conversation: conversation._id,
            messages: data.map((message) => ({ ...message, key: message._id! }))
        }
    });
}

function getDateJson(date: Date | string) {
    if (typeof date === "string") {
        return date;
    }
    return date.toJSON();
}
