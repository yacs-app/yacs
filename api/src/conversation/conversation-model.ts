import mongoose, { Types, type ProjectionType, type QueryFilter, type QueryOptions, type UpdateQuery } from "mongoose";
import { createLogger } from "src/libs/logger";
import User, { type IUserDoc, type IUserProps } from "../user/User";
import type { UserPayload } from "../user/user-model";
import { Message, type IMessageDoc, type IMessageProps, type MessageAuthor } from "src/message/message-model";
import { PendingEnvelope } from "src/envelope/envelope-model";
import { conversationSchema, type IConversation, type IConversationDoc, type IConversationProps } from "./conversation-schema";

export interface NewMessage extends IMessageProps {
  _id: Types.ObjectId;
}

export type ConversationChanges = Partial<Pick<IConversationProps, "name" | "code" | "isPublic">>;

const logger = createLogger("conversation/model");

interface PeerRow {
  _id: Types.ObjectId;
}

export class Conversation {
  public static readonly model = mongoose.model<IConversationDoc>("Conversation", conversationSchema);

  static async create(attributes: IConversationProps) {
    return new this(await this.model.create(attributes));
  }

  static findByCode(code: string) {
    return this.findOne({ code });
  }

  static async findOne(query: QueryFilter<IConversationProps>, projection?: ProjectionType<IConversationDoc>) {
    try {
      const conversation = await this.model.findOne(query, projection);
      if (!conversation) {
        return null;
      }
      return new this(conversation);
    } catch (err) {
      if (err instanceof mongoose.Error.CastError) {
        return null;
      }
      throw err;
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

  static findLean<T>(
    query: QueryFilter<IConversationProps>,
    projection?: ProjectionType<IConversationDoc>,
    options?: QueryOptions,
  ) {
    return this.model.find(query, projection, options).lean<T[]>();
  }

  static async *getPeerIds(userId: Types.ObjectId): AsyncIterableIterator<Types.ObjectId> {
    const rows = this.model
      .aggregate<PeerRow>()
      .match({ usersId: userId })
      .unwind("usersId")
      .match({ usersId: { $ne: userId } })
      .group({ _id: "$usersId" });
    for await (const row of rows) {
      yield row._id;
    }
  }

  /** The direct (non-group) conversation between two users, whichever of them started it. */
  static findDirect(a: Types.ObjectId, b: Types.ObjectId) {
    return this.findOne({ usersId: { $all: [a, b], $size: 2 }, isGroup: { $ne: true } });
  }

  static async exists(query: QueryFilter<IConversationProps>) {
    return Boolean(await this.model.exists(query));
  }

  public user?: User | UserPayload;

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
    const message = await Message.create({
      userId: user._id,
      conversationId: this._id,
      type: "info",
      text: this.isGroup ? `${user.name} joined` : "Accepted",
    });
    return message.attributes;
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

  async getMessages(user?: User, query: QueryFilter<IMessageDoc> = {}, take = 20) {
    const messages = await Message.findAll({ ...query, conversationId: this._id }, undefined, {
      sort: "-createdAt",
      limit: take,
    });
    const users = new Map<string, MessageAuthor>();
    if (this.attributes.isGroup) {
      for await (const localUser of User.find({ _id: messages.map((m) => m.userId) }, "name tmpName")) {
        users.set(localUser.id, { _id: localUser.id, name: localUser.name! });
      }
    }
    for (const message of messages) {
      if (user && message.userId.equals(user._id)) {
        message.isAuthor = true;
      } else if (this.attributes.isGroup) {
        message.user = users.get(String(message.userId));
      }
    }
    return messages;
  }

  getUserId(currentUser: User) {
    return this.attributes.usersId.find((id) => !id.equals(currentUser._id)) ?? null;
  }

  async getUser(currentUser: User) {
    const recipientId = this.getUserId(currentUser);
    return recipientId ? User.findById(recipientId) : null;
  }

  getUsers(currentUser?: User, query?: QueryFilter<IUserProps>, fields?: ProjectionType<IUserDoc>) {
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
    return this.attributes.usersId.some((id) => id.equals(user._id));
  }

  async withMessages(user: User) {
    this.messages = await this.getMessages(user);
  }

  async remove(user: User) {
    if (!this.hasUser(user)) {
      throw new Error("Not valid");
    }
    await Message.deleteMany({ conversationId: this._id });
    await PendingEnvelope.deleteForConversation(this._id);
    await this.attributes.deleteOne();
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
    const { attributes: message } = await Message.create(payload);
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
