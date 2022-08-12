import User from "./user.model";
import Conversation from "../conversation/conversation.model";
import Message from "../message/message.model";
import { ResponseError } from "../../error";
export class Permission {
    constructor(private user: User) {}

    async sendMessage(conversation: Conversation): Promise<void | never> {
        const unreads = await Message.getUnreads(conversation, this.user);
        if (unreads.length > 10) {
            throw new Error("Seems you trying to exhaust your friend by sending too many messages, relax...");
        }
    }
    async updateMessage(message: Message | null): Promise<void | never> {
        throw new ResponseError("You are not allowed to update this message");
    }
}
