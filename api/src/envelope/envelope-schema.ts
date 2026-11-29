import { Types, Schema } from "mongoose";
import type { IEnvelope } from "@yacs/dto/envelope";

export interface IPendingEnvelopeProps {
  deviceId: Types.ObjectId;
  conversationId: Types.ObjectId;
  envelopeId: string;
  envelope: IEnvelope;
}

export interface IPendingEnvelopeDoc extends IPendingEnvelopeProps {
  _id: Types.ObjectId;
  createdAt: Date;
}

export const pendingEnvelopeSchema = new Schema<IPendingEnvelopeDoc>(
  {
    deviceId: { type: Schema.Types.ObjectId, required: true },
    conversationId: { type: Schema.Types.ObjectId, required: true, index: true },
    envelopeId: { type: String, required: true },
    envelope: { type: Schema.Types.Mixed, required: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    minimize: false,
  },
);

pendingEnvelopeSchema.index({ deviceId: 1, envelopeId: 1 }, { unique: true });
pendingEnvelopeSchema.index({ deviceId: 1, createdAt: 1 });
