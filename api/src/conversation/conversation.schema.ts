import { Schema } from "mongoose";
import type { ObjectId, Document } from "mongoose";

interface IConversationMessage {
    _id: ObjectId;
    text: string;
    createdAt: Date;
}
export interface IConversationProps {
    userId: ObjectId;
    usersId: ObjectId[];
    name?: string;
    code?: string;
    isGroup?: boolean;
    isPublic?: boolean;
    option?: Record<string, string>;
    messages?: IConversationMessage[];
}

export interface IConversation extends Document, IConversationProps {
    _id: ObjectId;
    createdAt: Date;
    updatedAt: Date;
}

export const conversationSchema = new Schema<IConversation>(
    {
        userId: Schema.Types.ObjectId,
        name: String,
        usersId: [Schema.Types.ObjectId],
        code: String,
        isGroup: Boolean,
        isPublic: Boolean,
        option: Object,
        messages: [{ _id: Schema.Types.ObjectId, text: String, createdAt: Date }],
    },
    {
        timestamps: true,
    }
);
