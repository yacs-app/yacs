import mongoose, { Document, Schema } from "mongoose";
import User from "./User";
import Message from "./Message";

export interface IConversationProps {
    usersId: string[];
    text: string;
}

export interface IConversation extends Document, IConversationProps {
    createdAt: Date;
    updatedAt: Date;
}

const schema = new Schema({
    usersId: [Schema.Types.ObjectId],
}, {
    timestamps: true
});

export default class Conversation {
    public static readonly model = mongoose.model<IConversation>("Conversation", schema);
    static async create(attributes: IConversationProps) {
        return new this(await this.model.create(attributes))
    }
    
    static async findOne(...attributes: any[]) {
        const conversation = await this.model.findOne(...attributes);
        if (!conversation) {
            return null;
        }
        return new this(conversation)
    }
    
    static findById(id: string) {
        return this.findOne({_id: id});
    }
    
    static async find(...attributes: any[]): Promise<Conversation[]> {
        return (await this.model.find(...attributes)).map(conversation => new this(conversation));
    }
    
    constructor(public readonly attributes: IConversation) {
    }
    
    get id() {
        return this.attributes.id;
    }
    
    async remove(user: User) {
        if (!this.attributes.usersId.includes(user.id)) {
            throw new Error("Not valid");
        }
        await Message.model.deleteMany({ conversationId: this.attributes._id });
        await this.attributes.remove();
        return this;
    }
    
    async touch() {
        this.attributes.updatedAt = new Date();
        await this.attributes.save();
        return this;
    }
    
    async silent(user: User) {
        
    }
    
    toJSON() {
        return this.attributes.toJSON();
    }
}
