import { model } from "mongoose";
import type { ObjectId } from "mongoose";
import Debug from "debug";
import fs from "fs";
import type User from "../user/User";
import type { IUserProps } from "../user/User";
import { paths } from "../config";
import { messageSchema, MessageStatus } from "./message.schema";
import type { IMessage, IMessageProps } from "./message.schema";
import type { IMessageReadPayload } from "dto/events";
import type Conversation from "../conversation/conversation.model";
const debug = Debug("app:model:message");

export type { IMessage, IMessageProps };
export { MessageStatus };
interface IUpdateResponse {
    _id: ObjectId;
    conversationId: ObjectId;
    [key: string]: any;
}

export default class Message {
    public static readonly model = model<IMessage>("Message", messageSchema);

    static status = MessageStatus;

    constructor(public readonly attributes: IMessage, public isAuthor?: boolean, public user?: IUserProps) {}

    get text() {
        return this.attributes.text;
    }

    static async create(props: IMessageProps) {
        return new this(await this.model.create(props));
    }

    static async *find(...args: any[]) {
        for await (const message of this.model.find(...args)) {
            yield new this(message);
        }
    }

    static async findOne(...args: any[]) {
        const message = await this.model.findOne(...args);
        if (!message) {
            return null;
        }
        return new this(message);
    }

    static async findById(id: string | ObjectId) {
        return this.findOne({ _id: id });
    }

    static async getUnreads(conversation: Conversation, user: User): Promise<string[]> {
        const messages = await this.model.find(
            {
                conversationId: conversation._id,
                userId: { $ne: user._id },
                status: { $lt: MessageStatus.SEEN },
            },
            "_id"
        );
        return messages.map((x) => x.id);
    }

    static async read({ conversation, messages }: IMessageReadPayload): Promise<void> {
        await this.model.updateMany(
            {
                conversationId: conversation,
                _id: { $in: messages },
            },
            {
                status: MessageStatus.SEEN,
            }
        );
    }

    get userId() {
        return this.attributes.userId;
    }

    async getConversation() {
        const { default: Conversation } = await import("../conversation/conversation.model");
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

    async delete() {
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
