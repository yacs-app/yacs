import { Schema } from "mongoose";
import type { ObjectId, Document } from "mongoose";
export enum MessageStatus {
    SENDING = 0,
    SENT = 1,
    DELIVERED = 2,
    SEEN = 3,
    ACCEPTED = 4,
    REJECTED = 5,
    CANCELLED = 6,
    PROGRESS = 7,
    COMPLETED = 8,
    DECLINED = 9,
}

export interface IParentMessage {
    _id: ObjectId;
    text: string;
}
export interface IMessageProps {
    text: string;
    userId: ObjectId;
    type: "message" | "info" | "image" | "file" | "call";
    conversationId: ObjectId;
    status?: MessageStatus;
    thumb?: string;
    file?: string;
    mime?: string;
    size?: number;
    parent?: IParentMessage;
    error?: string;
}

export interface IMessage extends IMessageProps, Document {
    createdAt: Date;
}

export const messageSchema = new Schema(
    {
        text: { type: String, required: true },
        conversationId: { type: Schema.Types.ObjectId, required: true },
        userId: { type: Schema.Types.ObjectId, required: true },
        type: {
            type: String,
            enum: ["message", "info", "image", "file", "call"],
            default: "message",
        },
        parent: {
            _id: Schema.Types.ObjectId,
            text: String,
        },
        status: Number,
        thumb: String,
        mime: String,
        file: String,
        size: Number,
        error: String,
    },
    {
        timestamps: true,
    }
);
