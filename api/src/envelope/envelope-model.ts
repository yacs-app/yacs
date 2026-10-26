import { model } from "mongoose";
import { type IPendingEnvelopeDoc, pendingEnvelopeSchema } from "./envelope-schema";

export const PendingEnvelope = model<IPendingEnvelopeDoc>("PendingEnvelope", pendingEnvelopeSchema);
