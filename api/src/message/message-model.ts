import { isValidObjectId, Types, model, type ProjectionType, type QueryFilter, type QueryOptions } from "mongoose";
import type { Conversation } from "../conversation/conversation-model";
import { removeMedia } from "../libs/media";
import type User from "../user/User";
import { type IMessage, type IMessageDoc, type IMessageProps, messageSchema, MessageStatus } from "./message-schema";
import type { IMessageReadPayload } from "@yacs/dto/message";

export { type IMessage, type IMessageDoc, MessageStatus, type IMessageProps };

export interface MessageAuthor {
  _id: string;
  name: string;
}
export type MessageChanges = Partial<Pick<IMessageProps, "status" | "error" | "size">>;

interface UnreadGroup {
  _id: Types.ObjectId;
  unreads: Types.ObjectId[];
}

interface NewMessageId {
  kind: "new";
  _id: Types.ObjectId;
}

interface ExistingMessage {
  kind: "existing";
  message: IMessage;
}

export type MessageIdClaim = NewMessageId | ExistingMessage;

export interface UpdatedMessage extends MessageChanges {
  _id: Types.ObjectId;
  conversationId: Types.ObjectId;
}

export class Message {
  public static readonly model = model<IMessageDoc>("Message", messageSchema);

  static status = MessageStatus;

  constructor(
    public readonly attributes: IMessage,
    public isAuthor?: boolean,
    public user?: MessageAuthor,
  ) {}

  get text() {
    return this.attributes.text;
  }

  static async create(props: IMessageProps) {
    return new this(await this.model.create(props));
  }

  static async *find(...args: [QueryFilter<IMessageDoc>, ProjectionType<IMessageDoc>?]) {
    for await (const message of this.model.find(...args)) {
      yield new this(message);
    }
  }

  static async findOne(filter: QueryFilter<IMessageDoc>) {
    const message = await this.model.findOne(filter);
    if (!message) {
      return null;
    }
    return new this(message);
  }

  static async findById(id: string | Types.ObjectId) {
    return this.findOne({ _id: id });
  }

  static async claimId(id: unknown, userId: Types.ObjectId, conversationId: Types.ObjectId): Promise<MessageIdClaim | null> {
    if (typeof id !== "string" || !isValidObjectId(id)) {
      return null;
    }
    const existing = await this.model.findById(id);
    if (!existing) {
      return { kind: "new", _id: new Types.ObjectId(id) };
    }
    const isRetry = existing.userId.equals(userId) && existing.conversationId.equals(conversationId);
    return isRetry ? { kind: "existing", message: existing } : null;
  }

  static async findAll(
    filter: QueryFilter<IMessageDoc>,
    projection?: ProjectionType<IMessageDoc>,
    options?: QueryOptions<IMessageDoc>,
  ) {
    const messages = await this.model.find(filter, projection, options);
    return messages.map((message) => new this(message));
  }

  static async deleteMany(filter: QueryFilter<IMessageDoc>) {
    await this.model.deleteMany(filter);
  }

  static async getUnreadsByConversation(conversationIds: Types.ObjectId[], userId: Types.ObjectId) {
    const groups = await this.model.aggregate<UnreadGroup>([
      {
        $match: {
          conversationId: { $in: conversationIds },
          userId: { $ne: userId },
          status: { $lt: MessageStatus.SEEN },
        },
      },
      { $group: { _id: "$conversationId", unreads: { $push: "$_id" } } },
    ]);
    return new Map(groups.map((group) => [String(group._id), group.unreads.map(String)]));
  }

  static async getUnreads(conversation: Conversation, user: User): Promise<string[]> {
    const messages = await this.model.find(
      {
        conversationId: conversation._id,
        userId: { $ne: user._id },
        status: { $lt: MessageStatus.SEEN },
      },
      "_id",
    );
    return messages.map((x) => x.id);
  }

  static async read({ conversation, messages }: IMessageReadPayload): Promise<void> {
    await this.model.updateMany(
      {
        conversationId: conversation,
        _id: { $in: messages },
        type: { $ne: "call" },
      },
      {
        status: MessageStatus.SEEN,
      },
    );
  }

  get userId() {
    return this.attributes.userId;
  }

  async getConversation() {
    const { Conversation } = await import("../conversation/conversation-model");
    return Conversation.findById(this.attributes.conversationId);
  }

  async update(data: MessageChanges): Promise<UpdatedMessage | void> {
    const changes: MessageChanges = {};
    if (data.status !== undefined && data.status > (this.attributes.status ?? -1)) {
      changes.status = this.attributes.status = data.status;
    }
    if (data.error !== undefined) {
      changes.error = this.attributes.error = data.error;
    }
    if (data.size !== undefined) {
      changes.size = this.attributes.size = data.size;
    }
    if (!Object.keys(changes).length) {
      return;
    }
    await this.attributes.save();
    return { ...changes, _id: this.attributes._id, conversationId: this.attributes.conversationId };
  }

  async delete() {
    await removeMedia(this.attributes.file, this.attributes.thumb);
    await this.attributes.deleteOne();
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
