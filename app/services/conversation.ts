import { DeckSharp } from "@material-ui/icons";
import Axios from "axios";
import qs from "querystring";
import { Conversation, Conversations } from "../ext/models/conversation";
import { IConversation } from "../store/conversation/types";
import { dateToJson } from "./libs";
import { conversationSchemaToConversation } from "./schema-converter";

export const fetchAll = async (query: any = {}): Promise<IConversation[]> => {
    dateToJson(query);
    const { data } = await Axios.get<Uint8Array>(`/api/conversations?${qs.stringify(query)}`, {
        responseType: "arraybuffer"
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
            responseType: "arraybuffer"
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
