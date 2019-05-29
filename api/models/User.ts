import { Document, Schema, model } from "mongoose";

export interface IUser extends Document {
    name: string;
    isOnline: boolean;
    lastSeen: Date;
    createdAt: Date;
    updatedAt: Date;
}

const schema = new Schema({
    name: String,
    isOnline: Boolean,
    lastSeen: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

export default model<IUser>("User", schema);
