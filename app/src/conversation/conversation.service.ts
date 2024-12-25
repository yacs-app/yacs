import Axios from "axios";
import { Conversation, Conversations } from "dto/lib/conversation";
import { type IConversation, Types } from "./types";
import { dateToJson } from "../../libs/date";
import { conversationSchemaToConversation } from "./schema-converter";
import * as conversationAction from "./conversation.action";
import { store } from "../store";
import type { IUser } from "../user/types";
import axios from "axios";

export async function acceptCode(code: string) {
    try {
        const { data } = await Axios.post<IConversation>("/api/conversations/accept", { code });
        return data;
    } catch (err: any) {
        throw new Error(err.response?.data ?? err.message);
    }
}

export const fetchAll = async (query: any = {}): Promise<IConversation[]> => {
    dateToJson(query);
    const { data } = await Axios.get<Uint8Array>(`/api/conversations`, {
        params: query,
        responseType: "arraybuffer",
    });
    let conversations: Conversations;
    try {
        conversations = Conversations.decode(Buffer.from(data));
    } catch (err) {
        return [];
    }
    if (!conversations.data) {
        return [];
    }
    return conversations.data.map<IConversation>(conversationSchemaToConversation);
};

export const fetch = async (id: string) => {
    try {
        const { data } = await Axios.get<Uint8Array>(`/api/conversations/${id}`, {
            responseType: "arraybuffer",
        });
        const conversation = Conversation.decode(Buffer.from(data));
        return conversationSchemaToConversation(conversation);
    } catch (err: any) {
        throw err.response ? new Error(bufferToString(err.response.data)) : err;
    }
};

function bufferToString(buff: ArrayBuffer) {
    const decoder = new TextDecoder();
    return decoder.decode(buff);
}

export function onUpdateUser(payload: Partial<IUser>) {
    store.dispatch(conversationAction.updateUser(payload));
}

export function onConversationUpdate(payload: Partial<IConversation>) {
    store.dispatch({
        type: Types.UPDATE,
        payload,
    });
}

export async function connect(id: string) {
    try {
        const { data } = await axios.post<IConversation>(`/api/connect/${id}`);
        return data;
    } catch (err: any) {
        throw new Error(err.response?.data ?? err.message);
    }
}

export async function createConversation(props: Partial<IConversation>) {
    const { data } = await Axios.post<IConversation>("/api/conversations", props);
    return data;
}
