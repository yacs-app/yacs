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
}

export type EnvelopeKind = "message" | "status" | "delete";

export interface IEnvelope<K extends EnvelopeKind = EnvelopeKind, P = unknown> {
  id: string;
  kind: K;
  conversationId: string;
  from: string;
  createdAt: string;
  payload: P;
}

export interface IEnvelopeSendPayload {
  envelope: IEnvelope;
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
}

export interface IPeerTransferVerifyPayload extends IPeerTransferPayload {
  ticket: string;
}
