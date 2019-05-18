import { Document, Schema, model } from "mongoose";

export interface IUser extends Document {
    name: string;
    isOnline: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const schema = new Schema({
    name: String,
    isOnline: Boolean
}, {
    timestamps: true
});

export default model<IUser>("User", schema);
