import mongoose, { Document, Schema, FilterQuery } from "mongoose";
import _ from "lodash";
import fs from "fs";
import Debug from "debug";
import User, { IUserProps } from "../../models/User";
import Message, { IMessage } from "../message/message.model";
import { paths } from "../../config";

const debug = Debug("app:model:conversation");
export interface IConversationProps {
    userId: string;
    usersId: string[];
    name?: string;
    code?: string;
    isGroup?: boolean;
    isPublic?: boolean;
    option?: Record<string, string>;
    unreads: string[];
    messages?: { _id: string; text: string; createdAt: Date }[];
}

export interface IConversation extends Document, IConversationProps {
    createdAt: Date;
    updatedAt: Date;
}

const schema = new Schema<IConversation>(
    {
        userId: Schema.Types.ObjectId,
        name: String,
        usersId: [Schema.Types.ObjectId],
        code: String,
        isGroup: Boolean,
        isPublic: Boolean,
        option: Object,
        unreads: [Schema.Types.ObjectId],
        messages: [{ _id: Schema.Types.ObjectId, text: String, createdAt: Date }],
    },
    {
        timestamps: true,
    }
);

export default class Conversation {
    public static readonly model = mongoose.model<IConversation>("Conversation", schema);

    static async create(attributes: Optional<IConversationProps, "unreads">) {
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

    static findById(id: string, projection?: any) {
        return this.findOne({ _id: id }, projection);
    }

    static async *find(query: FilterQuery<IConversationProps>, projection?: any) {
        for await (const conversation of this.model.find(query, projection).cursor()) {
            yield new this(conversation);
        }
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
                users.set(localUser.id, { _id: localUser._id, name: localUser.name || localUser.tmpName! });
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
        const messagesWithFile = await Message.model.find({
            conversationId: this._id,
            type: "image",
        });

        for (const message of messagesWithFile) {
            if (!message.file) {
                continue;
            }
            try {
                await fs.promises.unlink(`${paths.public}${message.file}`);
                await fs.promises.unlink(`${paths.public}${message.thumb}`);
            } catch (err) {
                // let it go
            }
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
        // eslint-disable-next-line guard-for-in
        for (const k in _.pick(data, attrs)) {
            (this.attributes as any)[k] = (data as any)[k];
        }
        return this.save();
    }

    async addUnreads(messages: IMessage[]) {
        await Conversation.model.updateOne(
            {
                _id: this._id,
            },
            {
                updatedAt: new Date(),
                messages: messages.map((x) => ({ _id: x._id, text: x.text, createdAt: x.createdAt })),
                $push: { unreads: { $each: messages.map((x) => x._id) } },
            }
        );
        return this;
    }

    async removeUnreads(messages: IMessage[]) {
        await Conversation.model.updateOne(
            {
                _id: this._id,
            },
            {
                $pullAll: { unreads: messages.map((x) => x._id) },
            }
        );
        return this;
    }

    async save() {
        await this.attributes.save();
        return this;
    }

    toJSON() {
        if (!this.messages) {
            return this.attributes.toJSON();
        }
        return { ...this.attributes.toJSON(), messages: this.messages, user: this.user };
    }
}
