import { Schema, type Types } from "mongoose";

export interface ICallState {
  peerId: string;
  receiverId: Types.ObjectId;
  ringUntil: Date;
  acceptedAt?: Date;
  callerLeftAt?: Date;
  receiverLeftAt?: Date;
  pushed?: boolean;
}

export const callStateSchema = new Schema<ICallState>(
  {
    peerId: { type: String, required: true },
    receiverId: { type: Schema.Types.ObjectId, required: true },
    ringUntil: { type: Date, required: true },
    acceptedAt: Date,
    callerLeftAt: Date,
    receiverLeftAt: Date,
    pushed: Boolean,
  },
  { _id: false },
);
