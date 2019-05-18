import { Document, Schema, model } from "mongoose";

interface IMessage extends Document {
    text: string;
    createdAt: Date;
    updatedAt: Date;
    conversation_id: string;
}

const schema = new Schema({
    text: String,
    conversation_id: Schema.Types.ObjectId
}, {
    timestamps: true,
});

export default model<IMessage>("Message", schema);
