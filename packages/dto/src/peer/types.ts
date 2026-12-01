import type {
  PeerIdentity,
  PeerList,
  PeerListRequest,
  PeerRegisterRequest,
  PeerResolveRequest,
  PeerTarget,
  PeerTransferRequest,
  PeerTransferTicket,
  PeerTransferVerifyRequest,
} from "@yacs/dto/proto/peer";
import type { AnyEnvelope } from "../envelope/types.js";
import type { Plain } from "../plain.js";

// Shapes of the messages in proto/v1/peer.proto.
export type IPeerIdentity = Plain<PeerIdentity>;
export type IPeerTarget = Plain<PeerTarget>;
export type IPeerList = Plain<PeerList>;
export type IPeerRegisterPayload = Plain<PeerRegisterRequest>;
export type IPeerListPayload = Plain<PeerListRequest>;
export type IPeerResolvePayload = Plain<PeerResolveRequest>;
export type IPeerTransferPayload = Plain<PeerTransferRequest>;
export type IPeerTransferTicket = Plain<PeerTransferTicket>;
export type IPeerTransferVerifyPayload = Plain<PeerTransferVerifyRequest>;

// A PeerFrame carries an envelope in its domain shape (see envelope/types.ts).
export interface IPeerEnvelopeFrame {
  kind: "envelope";
  envelope: AnyEnvelope;
  ticket: string;
  media?: Uint8Array;
}

export interface IPeerAckFrame {
  kind: "ack";
  id: string;
}

export type IPeerFrame = IPeerEnvelopeFrame | IPeerAckFrame;
