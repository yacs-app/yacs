import { Document, Schema, model } from "mongoose";

interface IMessage extends Document {
    text: string;
    createdAt: Date;
    updatedAt: Date;
    userId: string;
    type: "message" | "info";
    conversationId: string;
}

const schema = new Schema({
    text: String,
    conversationId: Schema.Types.ObjectId,
    userId: Schema.Types.ObjectId,
    type: {
        type: String,
        enum: ["message", "info"]
    }
}, {
    timestamps: true,
});

export default class Message {
    public static readonly model = model<IMessage>("Message", schema);
    constructor(public readonly attributes: IMessage) {
    }
    get text() {
        return this.attributes.text;
    }
    toJSON() {
        return this.attributes.toJSON();
    }
}
