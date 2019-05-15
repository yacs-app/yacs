import { Document, Schema, model } from "mongoose";

export interface IUser extends Document {
    name: string;
}

const schema = new Schema({
    name: String
})

export default model<IUser>('User', schema);
