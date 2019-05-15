import { Document, Schema, model, Types } from "mongoose";
import {IUser} from "./User";

interface IConversation extends Document {
    users: IUser[];
    text: string;
}

const schema = new Schema({
    users: [Types.ObjectId],
});

export default model<IConversation>('Conversation', schema);
