import { Types, Schema, type HydratedDocument } from "mongoose";

interface IConversationMessage {
  _id: Types.ObjectId;
  text: string;
  createdAt: Date;
}
export interface IConversationProps {
  userId: Types.ObjectId;
  usersId: Types.ObjectId[];
  name?: string;
  code?: string;
  isGroup?: boolean;
  isPublic?: boolean;
  option?: Record<string, string>;
  messages?: IConversationMessage[];
  syncedDevices?: Types.ObjectId[];
}

export interface IConversationDoc extends IConversationProps {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}
export type IConversation = HydratedDocument<IConversationDoc>;

export const conversationSchema = new Schema<IConversationDoc>(
  {
    userId: Schema.Types.ObjectId,
    name: String,
    usersId: [Schema.Types.ObjectId],
    code: String,
    isGroup: Boolean,
    isPublic: Boolean,
    option: Object,
    messages: [{ _id: Schema.Types.ObjectId, text: String, createdAt: Date }],
    syncedDevices: [Schema.Types.ObjectId],
  },
  {
    timestamps: true,
  },
);
