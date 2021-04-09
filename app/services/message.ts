import Axios from "axios";
import qs from "querystring";
import { Messages } from "../ext/models/message";
import { IMessage } from "../store/conversation/types";
import { dateToJson } from "./libs";

export const fetchAll = async (conversation: string, query: any = {}): Promise<IMessage[]> => {
    dateToJson(query);
    const { data } = await Axios.get(`/api/conversations/${conversation}/messages?${qs.stringify(query)}`, {
        responseType: "arraybuffer"
    });
    try {
        const messages = Messages.decode(Buffer.from(data));
        if (!messages.data) {
            return [];
        }
        return messages.data.map((message) => ({
            ...message,
            user: message.user ? { ...message.user, lastSeen: new Date(message.user?.lastSeen) } : undefined,
            key: message._id,
            createdAt: new Date(message.createdAt)
        }));
    } catch (err) {
        return [];
    }
};
