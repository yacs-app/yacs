import { Types as ConversationTypes } from "../conversation/types";

export enum MessageEvents {
    UPDATE = "update message",
    SEND = "message",
}

export enum Types {
    UPDATE = ConversationTypes.UPDATE_MESSAGE
}
