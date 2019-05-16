import { Document, Schema, model } from "mongoose";
import {IUser} from "./User";

interface IConversation extends Document {
    users_id: string[];
    text: string;
}

const schema = new Schema({
    users_id: [Schema.Types.ObjectId],
});

export default model<IConversation>("Conversation", schema);
