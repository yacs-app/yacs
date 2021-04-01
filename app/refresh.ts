import Axios from "axios";
import * as device from "./device";
import store from "./store";
import qs from "querystring";
import { IConversation, IMessage, Types } from "./store/conversation/types";

device.onFocus(() => {
    updateConversation();
});

async function updateConversation() {
    const { conversation } = store.getState();
    const lastConversation = conversation.data?.[0];
    if (!lastConversation) {
        return;
    }
    // eslint-disable-next-line max-len
    const after = getDateJson(lastConversation.updatedAt);
    const { data } = await Axios.get<{ rows: IConversation[] }>(`/api/conversations?${qs.stringify({ after })}`);
    if (data.rows.length === 0) {
        return;
    }
    store.dispatch({
        type: Types.UPDATE_OR_APPEND,
        payload: data.rows
    });
}

export async function updateMessages(conversation: IConversation) {
    if (conversation.messages.length === 0) {
        return;
    }
    const lastMessage = conversation.messages[0];
    const after = getDateJson(lastMessage.createdAt);
    const { data } = await Axios.get<IMessage[]>(`/api/conversations/${conversation._id}/messages?${qs.stringify({ after })}`);
    if (!data.length) {
        return;
    }
    store.dispatch({
        type: Types.UPDATE_OR_APPEND_MESSAGES,
        payload: {
            conversation: conversation._id,
            messages: data
        }
    });
}

function getDateJson(date: Date | string) {
    if (typeof date === "string") {
        return date;
    }
    return date.toJSON();
}
