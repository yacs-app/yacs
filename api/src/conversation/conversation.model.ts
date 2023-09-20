import mongoose from "mongoose";
import type { FilterQuery, ObjectId, QueryOptions } from "mongoose";
import _ from "lodash";
import Debug from "debug";
import User from "../user/User";
import type { IUserProps } from "../user/User";
import Message from "../message/message.model";
import { conversationSchema } from "./conversation.schema";
import type { IConversation, IConversationProps } from "./conversation.schema";

const debug = Debug("app:model:conversation");
export default class Conversation {
    public static readonly model = mongoose.model<IConversation>("Conversation", conversationSchema);

    static async create(attributes: IConversationProps) {
        return new this(await this.model.create(attributes as any));
    }

    static async findByCode(code: string) {
        const c = await this.model.findOne({ code });
        if (!c) {
            return null;
        }
        return new this(c);
    }

    static async findOne(query: FilterQuery<IConversationProps>, projection?: any) {
        try {
            const conversation = await this.model.findOne(query, projection);
            if (!conversation) {
                return null;
            }
            return new this(conversation);
        } catch (err) {
            return null;
        }
    }

    static findById(id: string | ObjectId, projection?: any) {
        return this.findOne({ _id: id }, projection);
    }

    static async *find(query: FilterQuery<IConversationProps>, projection?: any, options?: QueryOptions) {
        for await (const conversation of this.model.find(query, projection, options).cursor()) {
            yield new this(conversation);
        }
    }

    static async exists(query: FilterQuery<IConversationProps>) {
        return Boolean(await this.model.exists(query));
    }

    public user?: User;

    constructor(public readonly attributes: IConversation, public messages?: Message[]) {}

    get id() {
        return this.attributes.id;
    }

    get _id() {
        return this.attributes._id;
    }

    get isGroup() {
        return this.attributes.isGroup;
    }

    get isPublic() {
        return this.attributes.isPublic;
    }

    async accept(user: User) {
        const message = await Message.model.create({
            userId: user._id,
            conversationId: this._id,
            type: "info",
            text: this.isGroup ? `${user.name} joined` : "Accepted",
        });
        this.attributes.usersId.push(user._id);
        if (!this.isGroup) {
            this.attributes.code = undefined;
        }
        await this.save();
        return message;
    }

    async getMessages(user?: User, query: Record<string, any> = {}, take = 20) {
        const rawMessages = await Message.model
            .find({ ...query, conversationId: this._id })
            .sort("-createdAt")
            .limit(take);
        if (this.attributes.isGroup) {
            const users = new Map<string, { _id: string; name: string }>();
            for (const localUser of await User.model.find({ _id: rawMessages.map((m) => m.userId) })) {
                users.set(localUser.id, { _id: String(localUser._id), name: localUser.name || localUser.tmpName! });
            }
            return rawMessages.map((message) => {
                if (user && message.userId.toString() === user.id) {
                    return new Message(message, true);
                }
                const m = new Message(message);
                m.user = users.get(message.userId.toString()) as any;
                return m;
            });
        }

        return rawMessages.map((message) => {
            if (user && message.userId.toString() === user.id) {
                return new Message(message, true);
            }
            return new Message(message);
        });
    }

    getUserId(currentUser: User) {
        for (const u of this.attributes.usersId) {
            if (u.toString() !== currentUser.id) {
                return u;
            }
        }
        return null;
    }

    async getUser(currentUser: User) {
        for (const u of this.attributes.usersId) {
            if (u.toString() !== currentUser.id) {
                return User.findById(u);
            }
        }
        return null;
    }

    getUsers(currentUser?: User, query?: FilterQuery<IUserProps>, fields?: any) {
        if (!currentUser) {
            return User.find({ ...query, _id: { $in: this.attributes.usersId } }, fields);
        }
        return User.find(
            {
                ...query,
                $and: [{ _id: { $in: this.attributes.usersId } }, { _id: { $ne: currentUser._id } }],
            },
            fields
        );
    }

    hasUser(user: User) {
        return !!this.attributes.usersId.find((oldId) => oldId.toString() === user.id);
    }

    async withMessages(user: User) {
        this.messages = await this.getMessages(user);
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
        debug("user", user.id);
        return this;
    }

    update(data: Partial<IConversationProps>, attrs = ["name", "code", "isGroup", "userId", "isPublic"]) {
        for (const k in _.pick(data, attrs)) {
            (this.attributes as any)[k] = (data as any)[k];
        }
        return this.save();
    }

    async save() {
        await this.attributes.save();
        return this;
    }

    async addMessage(payload: any) {
        const message = await Message.model.create(payload);
        this.attributes.messages = [{ _id: message._id, text: message.text, createdAt: message.createdAt }];
        await this.save();
        return message;
    }

    toJSON() {
        if (!this.messages) {
            return this.attributes.toJSON();
        }
        return { ...this.attributes.toJSON(), messages: this.messages, user: this.user };
    }
}
