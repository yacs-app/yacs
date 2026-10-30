import mongoose, { Types, type ProjectionType, type QueryFilter, type QueryOptions, type UpdateQuery } from "mongoose";
import { createLogger } from "src/libs/logger";
import User, { type IUserProps } from "../user/User";
import { Message, type IMessageProps } from "src/message/message-model";
import { PendingEnvelope } from "src/envelope/envelope-model";
import { conversationSchema, type IConversation, type IConversationDoc, type IConversationProps } from "./conversation-schema";
import { ok } from "assert";

export interface NewMessage extends IMessageProps {
  _id: Types.ObjectId;
}

export type ConversationChanges = Partial<Pick<IConversationProps, "name" | "code" | "isPublic">>;

interface UserSummary {
  _id: string;
  name: string;
}

const logger = createLogger("conversation/model");
export class Conversation {
  public static readonly model = mongoose.model<IConversationDoc>("Conversation", conversationSchema);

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

  static async findOne(query: QueryFilter<IConversationProps>, projection?: ProjectionType<IConversationDoc>) {
    try {
      const conversation = await this.model.findOne(query, projection);
      if (!conversation) {
        return null;
      }
      return new this(conversation);
    } catch (err) {
      ok(err instanceof Error);
      logger.error("Something wrong with finding doc %o", err);
      return null;
    }
  }

  static findById(id: string | Types.ObjectId, projection?: ProjectionType<IConversationDoc>) {
    return this.findOne({ _id: id }, projection);
  }

  static async *find(
    query: QueryFilter<IConversationProps>,
    projection?: ProjectionType<IConversationDoc>,
    options?: QueryOptions,
  ) {
    for await (const conversation of this.model.find(query, projection, options).cursor()) {
      yield new this(conversation);
    }
  }

  static async findOneAndUpdate(
    query: QueryFilter<IConversationDoc>,
    update: UpdateQuery<IConversationDoc>,
    projection?: ProjectionType<IConversationDoc>,
  ) {
    const conversation = await this.model.findOneAndUpdate(query, update, { returnDocument: "after", projection });
    return conversation ? new this(conversation) : null;
  }

  static async exists(query: QueryFilter<IConversationProps>) {
    return Boolean(await this.model.exists(query));
  }

  public user?: User;

  constructor(
    public readonly attributes: IConversation,
    public messages?: Message[],
  ) {}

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
    const filter: QueryFilter<IConversationDoc> = { _id: this._id, usersId: { $ne: user._id } };
    const update: UpdateQuery<IConversationDoc> = { $push: { usersId: user._id } };
    if (!this.isGroup) {
      filter["usersId.1"] = { $exists: false };
      update.$unset = { code: 1 };
    }
    const accepted = await Conversation.findOneAndUpdate(filter, update);
    if (!accepted) {
      return null;
    }
    this.attributes.usersId = accepted.attributes.usersId;
    this.attributes.code = accepted.attributes.code;
    return Message.model.create({
      userId: user._id,
      conversationId: this._id,
      type: "info",
      text: this.isGroup ? `${user.name} joined` : "Accepted",
    });
  }

  async markSynced(deviceId: Types.ObjectId) {
    const updated = await Conversation.findOneAndUpdate(
      { _id: this._id },
      { $addToSet: { syncedDevices: deviceId } },
      "syncedDevices",
    );
    this.attributes.syncedDevices = updated?.attributes.syncedDevices ?? [];
    return new Set(this.attributes.syncedDevices.map(String));
  }

  async getMessages(user?: User, query: Record<string, any> = {}, take = 20) {
    const rawMessages = await Message.model
      .find({ ...query, conversationId: this._id })
      .sort("-createdAt")
      .limit(take);
    if (this.attributes.isGroup) {
      const users = new Map<string, UserSummary>();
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

  getUsers(currentUser?: User, query?: QueryFilter<IUserProps>, fields?: any) {
    if (!currentUser) {
      return User.find({ ...query, _id: { $in: this.attributes.usersId } }, fields);
    }
    return User.find(
      {
        ...query,
        $and: [{ _id: { $in: this.attributes.usersId } }, { _id: { $ne: currentUser._id } }],
      },
      fields,
    );
  }

  hasUser(user: User) {
    return !!this.attributes.usersId.find((oldId) => oldId.toString() === user.id);
  }

  async withMessages(user: User) {
    this.messages = await this.getMessages(user);
  }

  async remove(user: User) {
    if (!this.attributes.usersId.some((id) => id.equals(user._id))) {
      throw new Error("Not valid");
    }
    await Message.model.deleteMany({ conversationId: this.attributes._id });
    await PendingEnvelope.deleteMany({ conversationId: this.attributes._id });
    await this.attributes.deleteOne();
    return this;
  }

  async touch() {
    this.attributes.updatedAt = new Date();
    await this.attributes.save();
    return this;
  }

  async silent(user: User) {
    logger.debug("User silenced: %s", user.id);
    return this;
  }

  update(data: ConversationChanges) {
    this.attributes.set(data);
    return this.save();
  }

  async save() {
    await this.attributes.save();
    return this;
  }

  async addMessage(payload: NewMessage) {
    const message = await Message.model.create(payload);
    this.attributes.messages = [{ _id: message._id as Types.ObjectId, text: message.text, createdAt: message.createdAt }];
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
