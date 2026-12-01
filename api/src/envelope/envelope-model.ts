import { model, type Types } from "mongoose";
import type { IEnvelope } from "@yacs/dto/envelope";
import { type IPendingEnvelopeDoc, pendingEnvelopeSchema } from "./envelope-schema";

type ObjectIdLike = string | Types.ObjectId;

export class PendingEnvelope {
  public static readonly model = model<IPendingEnvelopeDoc>("PendingEnvelope", pendingEnvelopeSchema);

  static async enqueue(deviceId: ObjectIdLike, envelope: IEnvelope) {
    await this.model.updateOne(
      { deviceId, envelopeId: envelope.id },
      { $setOnInsert: { conversationId: envelope.conversationId, envelope } },
      { upsert: true },
    );
  }

  static async enqueueLatest(deviceId: ObjectIdLike, envelope: IEnvelope) {
    await this.model.updateOne(
      { deviceId, envelopeId: envelope.id },
      { $set: { conversationId: envelope.conversationId, envelope } },
      { upsert: true },
    );
  }

  static async takeForDevice(deviceId: ObjectIdLike, limit: number): Promise<IEnvelope[]> {
    const rows = await this.model.find({ deviceId }, "envelope").sort("createdAt").limit(limit).lean();
    return rows.map((row) => row.envelope);
  }

  static async ack(deviceId: ObjectIdLike, envelopeIds: string[]) {
    await this.model.deleteMany({ deviceId, envelopeId: { $in: envelopeIds } });
  }

  static async deleteForDevice(deviceId: ObjectIdLike) {
    await this.model.deleteMany({ deviceId });
  }

  static async deleteForConversation(conversationId: ObjectIdLike) {
    await this.model.deleteMany({ conversationId });
  }
}
