import { Document, Schema, model } from "mongoose";

interface IMessage extends Document {
    text: string;
    createdAt: Date;
    updatedAt: Date;
    userId: string;
    conversationId: string;
}

const schema = new Schema({
    text: String,
    conversationId: Schema.Types.ObjectId,
    userId: Schema.Types.ObjectId
}, {
    timestamps: true,
});

export default model<IMessage>("Message", schema);
