import { Document, Schema, model } from "mongoose";

interface IConversation extends Document {
    usersId: string[];
    text: string;
    createdAt: Date;
    updatedAt: Date;
}

const schema = new Schema({
    usersId: [Schema.Types.ObjectId],
}, {
    timestamps: true
});

export default model<IConversation>("Conversation", schema);
