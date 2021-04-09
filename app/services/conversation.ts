import Axios from "axios";
import qs from "querystring";
import { Conversations } from "../ext/models/conversation";
import { IConversation } from "../store/conversation/types";

export const fetchAll = async (query: any): Promise<IConversation[]> => {
    const { data } = await Axios.get<Uint8Array>(`/api/conversations?${qs.stringify(query)}`, {
        responseType: "arraybuffer"
    });
    let conversations: Conversations;
    try {
        conversations = Conversations.decode(Buffer.from(data));
    } catch (err) {
        return [];
    }
    console.log({ conversations });
    return conversations.data.map<IConversation>((conversation) => ({
        ...conversation,
        typing: false,
        createdAt: new Date(conversation.createdAt),
        updatedAt: new Date(conversation.updatedAt),
        unreads: conversation.unreads ?? [],
        user: conversation.user ? { ...conversation.user, lastSeen: new Date(conversation.user.lastSeen) } : undefined,
        messages:
            conversation.messages?.map((message) => ({
                ...message,
                user: message.user ? { ...message.user, lastSeen: new Date(message.user.lastSeen) } : undefined,
                status: message.status as any,
                key: message._id!,
                createdAt: new Date(message.createdAt)
            })) ?? []
    }));
};
