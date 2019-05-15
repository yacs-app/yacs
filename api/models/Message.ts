import { Document, Schema, model } from "mongoose";

interface IMessage extends Document {
    text: string;
}

const schema = new Schema({
    text: String,
});

export default model<IMessage>('Message', schema);
