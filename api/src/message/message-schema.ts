import { Types, Schema, type HydratedDocument } from "mongoose";
import { MESSAGE_TYPES, MessageStatus, type MessageType } from "@yacs/dto/message-meta";
import { callStateSchema, type ICallState } from "../call/call-schema";

export { MessageStatus };

export interface IParentMessage {
  _id: Types.ObjectId;
  text: string;
}
export interface IMessageProps {
  text: string;
  userId: Types.ObjectId;
  type: MessageType;
  conversationId: Types.ObjectId;
  status?: MessageStatus;
  thumb?: string;
  file?: string;
  mime?: string;
  size?: number;
  parent?: IParentMessage;
  error?: string;
  call?: ICallState;
}

export interface IMessageDoc extends IMessageProps {
  _id: Types.ObjectId;
  createdAt: Date;
}
export type IMessage = HydratedDocument<IMessageDoc>;

export const messageSchema = new Schema<IMessageDoc>(
  {
    text: { type: String, required: true },
    conversationId: { type: Schema.Types.ObjectId, required: true },
    userId: { type: Schema.Types.ObjectId, required: true },
    type: {
      type: String,
      enum: [...MESSAGE_TYPES],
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
    call: {
      type: callStateSchema,
      default: undefined,
    },
  },
  {
    timestamps: true,
  },
);

const liveCall = { partialFilterExpression: { call: { $exists: true } } };
messageSchema.index({ "call.receiverId": 1 }, liveCall);
messageSchema.index({ userId: 1 }, { ...liveCall, name: "live_call_caller" });
messageSchema.index({ "call.ringUntil": 1 }, liveCall);
