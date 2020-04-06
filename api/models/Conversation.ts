import mongoose, { Document, Schema } from "mongoose";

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
    
    static async find(...attributes: any[]): Promise<Conversation[]> {
        return (await this.model.find(...attributes)).map(conversation => new this(conversation));
    }
    
    constructor(public readonly attributes: IConversation) {
    }
}
