import type { MessageStatus, MessageType } from "../message.js";

export type EnvelopeKind = "message" | "status" | "delete";

export interface IEnvelopeParent {
  _id: string;
  text: string;
}

export interface IEnvelopeMessage {
  _id: string;
  text: string;
  type: MessageType;
  status?: MessageStatus;
  createdAt: string;
  parent?: IEnvelopeParent;
  file?: string;
  thumb?: string;
  mime?: string;
  size?: number;
  userId?: string;
  conversationId?: string;
}

export interface IEnvelopeStatus {
  messages: string[];
  status: MessageStatus;
}

export interface IEnvelopeDelete {
  messages: string[];
}

export interface IEnvelope<K extends EnvelopeKind = EnvelopeKind, P = unknown> {
  id: string;
  kind: K;
  conversationId: string;
  from: string;
  createdAt: string;
  payload: P;
}

export type MessageEnvelope = IEnvelope<"message", IEnvelopeMessage>;
export type StatusEnvelope = IEnvelope<"status", IEnvelopeStatus>;
export type DeleteEnvelope = IEnvelope<"delete", IEnvelopeDelete>;
export type AnyEnvelope = MessageEnvelope | StatusEnvelope | DeleteEnvelope;

export interface IEnvelopeSendPayload {
  envelope: AnyEnvelope;
  delivered: string[];
}

export interface IEnvelopeSendResult {
  status: "ok";
  stored: boolean;
}
