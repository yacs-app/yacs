import { create, fromBinary, toBinary, type MessageInitShape } from "@bufbuild/protobuf";
import {
  EnvelopeAckSchema,
  EnvelopeBatchSchema,
  EnvelopeSchema,
  EnvelopeSendSchema,
  type Envelope,
  type EnvelopeMessage,
} from "@yacs/dto/proto/envelope";
import { CodecError, toBytes } from "../bytes.js";
import { isMessageType } from "../message.js";
import type { AnyEnvelope, IEnvelopeMessage, IEnvelopeSendPayload } from "./types.js";

export type EnvelopeInit = MessageInitShape<typeof EnvelopeSchema>;

export interface EncodedBatch {
  data: Uint8Array;
  invalid: string[];
}

export interface DecodedBatch {
  envelopes: AnyEnvelope[];
  invalid: string[];
}

function isoDate(value: unknown) {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return typeof value === "string" ? value : new Date().toISOString();
}

function messageToProto(payload: IEnvelopeMessage): EnvelopeInit["payload"] {
  if (!payload?._id || !isMessageType(payload.type)) {
    throw new CodecError("Invalid message payload");
  }
  return {
    case: "message",
    value: {
      id: String(payload._id),
      text: payload.text ?? "",
      type: payload.type,
      status: payload.status ?? undefined,
      createdAt: isoDate(payload.createdAt),
      parent: payload.parent ? { id: String(payload.parent._id), text: payload.parent.text ?? "" } : undefined,
      file: payload.file ?? undefined,
      thumb: payload.thumb ?? undefined,
      mime: payload.mime ?? undefined,
      size: payload.size ?? undefined,
      userId: payload.userId === undefined ? undefined : String(payload.userId),
      conversationId: payload.conversationId === undefined ? undefined : String(payload.conversationId),
    },
  };
}

function messageFromProto(message: EnvelopeMessage): IEnvelopeMessage {
  if (!isMessageType(message.type)) {
    throw new CodecError(`Unknown message type ${message.type}`);
  }
  return {
    _id: message.id,
    text: message.text,
    type: message.type,
    status: message.status,
    createdAt: message.createdAt,
    parent: message.parent ? { _id: message.parent.id, text: message.parent.text } : undefined,
    file: message.file,
    thumb: message.thumb,
    mime: message.mime,
    size: message.size,
    userId: message.userId,
    conversationId: message.conversationId,
  };
}

export function envelopeToProto(envelope: AnyEnvelope): EnvelopeInit {
  const base = {
    id: envelope.id,
    conversationId: String(envelope.conversationId),
    from: String(envelope.from),
    createdAt: isoDate(envelope.createdAt),
  };
  switch (envelope.kind) {
    case "message":
      return { ...base, payload: messageToProto(envelope.payload) };
    case "status":
      return { ...base, payload: { case: "status", value: envelope.payload } };
    case "delete":
      return { ...base, payload: { case: "delete", value: envelope.payload } };
    default:
      throw new CodecError("Unknown envelope kind");
  }
}

export function envelopeFromProto(envelope: Envelope): AnyEnvelope {
  const base = { id: envelope.id, conversationId: envelope.conversationId, from: envelope.from, createdAt: envelope.createdAt };
  const { payload } = envelope;
  switch (payload.case) {
    case "message":
      return { ...base, kind: "message", payload: messageFromProto(payload.value) };
    case "status":
      return { ...base, kind: "status", payload: { messages: payload.value.messages, status: payload.value.status } };
    case "delete":
      return { ...base, kind: "delete", payload: { messages: payload.value.messages } };
    default:
      throw new CodecError("Envelope has no payload");
  }
}

export function encodeEnvelope(envelope: AnyEnvelope) {
  return toBinary(EnvelopeSchema, create(EnvelopeSchema, envelopeToProto(envelope)));
}

export function decodeEnvelope(data: unknown) {
  return envelopeFromProto(fromBinary(EnvelopeSchema, toBytes(data)));
}

export function encodeEnvelopeBatch(envelopes: AnyEnvelope[]): EncodedBatch {
  const encoded: EnvelopeInit[] = [];
  const invalid: string[] = [];
  for (const envelope of envelopes) {
    try {
      encoded.push(envelopeToProto(envelope));
    } catch {
      invalid.push(envelope.id);
    }
  }
  return { data: toBinary(EnvelopeBatchSchema, create(EnvelopeBatchSchema, { envelopes: encoded })), invalid };
}

export function decodeEnvelopeBatch(data: unknown): DecodedBatch {
  const envelopes: AnyEnvelope[] = [];
  const invalid: string[] = [];
  for (const envelope of fromBinary(EnvelopeBatchSchema, toBytes(data)).envelopes) {
    try {
      envelopes.push(envelopeFromProto(envelope));
    } catch {
      invalid.push(envelope.id);
    }
  }
  return { envelopes, invalid };
}

export function encodeEnvelopeSend({ envelope, delivered }: IEnvelopeSendPayload) {
  return toBinary(EnvelopeSendSchema, create(EnvelopeSendSchema, { envelope: envelopeToProto(envelope), delivered }));
}

export function decodeEnvelopeSend(data: unknown): IEnvelopeSendPayload {
  const { envelope, delivered } = fromBinary(EnvelopeSendSchema, toBytes(data));
  if (!envelope) {
    throw new CodecError("Missing envelope");
  }
  return { envelope: envelopeFromProto(envelope), delivered };
}

export function encodeEnvelopeAck(ids: string[]) {
  return toBinary(EnvelopeAckSchema, create(EnvelopeAckSchema, { ids }));
}

export function decodeEnvelopeAck(data: unknown) {
  return fromBinary(EnvelopeAckSchema, toBytes(data)).ids;
}
