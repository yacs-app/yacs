import store from "../store";
import { IConversation, Types } from "./types";
import * as conversationService from "./conversation.service";
import * as messageService from "../message/message.service";
import { Types as MessageTypes } from "../message/types";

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
        type: Types.PREPEND,
        payload: conversations,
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
        type: MessageTypes.PREPEND,
        conversationId: conversation._id,
        payload: data.map((message) => ({ ...message, key: message._id! })),
    });

    store.dispatch({
        type: Types.UPDATE,
        payload: {
            _id: conversation._id,
            messages: [data[data.length - 1]],
            unreads: data.map((x) => x._id!),
        },
    });
}

function getDateJson(date: Date | string) {
    if (typeof date === "string") {
        return date;
    }
    return date.toJSON();
}
