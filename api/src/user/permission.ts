import type User from "./user.model";
import type Conversation from "../conversation/conversation.model";
import type Message from "../message/message.model";
import { ResponseError } from "../error";
export class Permission {
    constructor(private user: User) {}

    async sendMessage(conversation: Conversation, recipient: User): Promise<void | never> {
        // yet to be implemented
    }
    async updateMessage(message: Message | null): Promise<void | never> {
        throw new ResponseError("You are not allowed to update this message");
    }
}
