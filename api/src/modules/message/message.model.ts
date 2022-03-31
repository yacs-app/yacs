import { Document, Schema, model } from "mongoose";
import Conversation from "../conversation/conversation.model";
import Debug from "debug";
import fs from "fs";
import User, { IUserProps } from "../../models/User";
import { paths } from "../../config";

const debug = Debug("app:model:message");

interface IParentMessage {
    _id: string;
    text: string;
}
interface IMessageProps {
    text: string;
    userId: string;
    type: "message" | "info" | "image" | "file" | "call";
    conversationId: string;
    status?: MessageStatus;
    thumb?: string;
    file?: string;
    mime?: string;
    size?: number;
    parent?: IParentMessage;
    error?: string;
}

export interface IMessage extends IMessageProps, Document {
    createdAt: Date;
}

const schema = new Schema(
    {
        text: { type: String, required: true },
        conversationId: { type: Schema.Types.ObjectId, required: true },
        userId: { type: Schema.Types.ObjectId, required: true },
        type: {
            type: String,
            enum: ["message", "info", "image", "file", "call"],
            default: "message",
        },
        parent: {
            _id: Schema.Types.ObjectId,
            text: String,
        },
        status: Number,
        thumb: String,
        mime: String,
        file: String,
        size: Number,
        error: String,
    },
    {
        timestamps: true,
    }
);

export enum MessageStatus {
    SENDING = 0,
    SENT = 1,
    DELIVERED = 2,
    SEEN = 3,
    ACCEPTED = 4,
    REJECTED = 5,
    CANCELLED = 6,
    PROGRESS = 7,
    COMPLETED = 8,
    DECLINED = 9,
}

interface IUpdateResponse {
    _id: string;
    conversationId: string;
    [key: string]: any;
}

export default class Message {
    public static readonly model = model<IMessage>("Message", schema);

    static status = MessageStatus;

    constructor(public readonly attributes: IMessage, public isAuthor?: boolean, public user?: IUserProps) {}

    get text() {
        return this.attributes.text;
    }

    static async create(props: IMessageProps) {
        return new this(await this.model.create(props));
    }

    static async findOne(...args: any[]) {
        const message = await this.model.findOne(...args);
        if (!message) {
            return null;
        }
        return new this(message);
    }

    static async findById(id: string) {
        return this.findOne({ _id: id });
    }

    get userId() {
        return this.attributes.userId;
    }

    getConversation() {
        return Conversation.findById(this.attributes.conversationId);
    }

    async update(data: Record<string, any>): Promise<IUpdateResponse | void> {
        let isDirty = false;
        for (const d in data) {
            // eslint-disable-next-line no-prototype-builtins
            if (!data.hasOwnProperty(d)) {
                continue;
            }
            if (d === "status" && this.attributes.status && data.status <= this.attributes.status) {
                continue;
            }
            isDirty = true;
            (this.attributes as any)[d] = data[d];
        }
        if (!isDirty) {
            return;
        }
        await this.attributes.save();
        return { ...data, _id: this.attributes._id, conversationId: this.attributes.conversationId };
    }

    async getConnectionId(user: User) {
        const conversation = await this.getConversation();
        return conversation?.attributes.usersId.find((a) => a.toString() !== user.id);
    }

    async remove() {
        if (this.attributes.file) {
            try {
                await fs.promises.unlink(`${paths.public}${this.attributes.file}`);
                await fs.promises.unlink(`${paths.public}${this.attributes.thumb}`);
            } catch (err) {
                debug("%o", err);
            }
        }
        await this.attributes.remove();
        return this;
    }

    get id() {
        return this.attributes.id;
    }

    toJSON() {
        return {
            isAuthor: this.isAuthor,
            user: this.user,
            ...this.attributes.toJSON(),
        };
    }
}
