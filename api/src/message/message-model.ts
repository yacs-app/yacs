import { Types, model, type ProjectionType, type QueryFilter } from "mongoose";
import type { Conversation } from "../conversation/conversation-model";
import { removeMedia } from "../libs/media";
import type User from "../user/User";
import type { IUserProps } from "../user/User";
import { type IMessage, type IMessageDoc, type IMessageProps, messageSchema, MessageStatus } from "./message-schema";
import type { IMessageReadPayload } from "@yacs/dto/events";

export { type IMessage, MessageStatus, type IMessageProps };
export type MessageChanges = Partial<Pick<IMessageProps, "status" | "error" | "size">>;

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
    public user?: IUserProps,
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

  async getConnectionId(user: User) {
    const conversation = await this.getConversation();
    return conversation?.attributes.usersId.find((a) => a.toString() !== user.id);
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
