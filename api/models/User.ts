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

export default class User {
    public static readonly model = model<IUser>("User", schema);
    constructor(public readonly attributes: IUser) {
    }
    
    static async create(args: Record<string, any>) {
        const user = await this.model.create(args);
        return new this(user);
    }
    
    static async findById(id: string) {
        const user = await this.model.findById(id);
        if (!user) {
            return null;
        }
        return new this(user);
    }
    
    static async findOne(...args: any[]) {
        const user = await this.model.findOne(...args);
        if (!user) {
            return null;
        }
        return new this(user);
    }
    
    get _id() {
        return this.attributes._id;
    }
}
