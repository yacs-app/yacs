export enum EnvelopeEvent {
  SEND = "es",
  RECEIVE = "eR",
  SYNC = "eS",
  ACK = "ea",
}

export enum PeerEvent {
  REGISTER = "pr",
  LIST = "pl",
  RESOLVE = "pR",
  TRANSFER_TICKET = "pt",
  TRANSFER_VERIFY = "pv",
  TRANSFER_OFFER = "po",
  TRANSFER_WITHDRAW = "pw",
}

import type { MessageType } from "../message-meta.js";

export type EnvelopeKind = "message" | "status" | "delete";

export interface IEnvelopeParent {
  _id: string;
  text: string;
}

export interface IEnvelopeMessage {
  _id: string;
  text: string;
  type: MessageType;
  status?: number;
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
  status: number;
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

export interface IEnvelopeAckPayload {
  ids: string[];
}

export interface IPeerRegisterPayload {
  peerId: string;
}

export interface IPeerListPayload {
  conversationId: string;
}

export interface IPeerIdentity {
  userId: string;
  deviceId: string;
}

export interface IPeerTarget extends IPeerIdentity {
  peerId: string;
  ticket: string;
}

export interface IPeerList {
  devices: IPeerIdentity[];
  peers: IPeerTarget[];
}

export interface IPeerResolvePayload {
  ticket: string;
}

export interface IPeerTransferPayload {
  messageId: string;
}

export interface IPeerTransferTicket {
  ticket: string;
  peerId?: string;
}

export interface IPeerTransferVerifyPayload extends IPeerTransferPayload {
  ticket: string;
}
