import { Document, Schema, model } from "mongoose";

interface IConversation extends Document {
    users_id: string[];
    text: string;
    createdAt: Date;
    updatedAt: Date;
}

const schema = new Schema({
    users_id: [Schema.Types.ObjectId],
}, {
    timestamps: true
});

export default model<IConversation>("Conversation", schema);
