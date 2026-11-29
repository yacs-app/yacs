import { create, fromBinary, toBinary, type DescMessage, type MessageInitShape, type MessageShape } from "@bufbuild/protobuf";
import { CallAnswerRequestSchema, CallAnswerResultSchema } from "@yacs/dto/proto/call";
import { OkSchema } from "@yacs/dto/proto/common";
import {
  PeerListRequestSchema,
  PeerLookupSchema,
  PeerRegisterRequestSchema,
  PeerResolveRequestSchema,
  PeerTransferRequestSchema,
  PeerTransferTicketSchema,
  PeerTransferVerifyRequestSchema,
} from "@yacs/dto/proto/peer";
import { isBinary, toBytes } from "./bytes.js";
import type { ICallAnswerPayload, ICallAnswerResult } from "./call.js";
import type { IEnvelopeSendResult } from "./envelope/types.js";
import { CallEvent, EnvelopeEvent, PeerEvent } from "./events.js";
import type {
  IPeerIdentity,
  IPeerListPayload,
  IPeerRegisterPayload,
  IPeerResolvePayload,
  IPeerTransferPayload,
  IPeerTransferTicket,
  IPeerTransferVerifyPayload,
} from "./peer/types.js";

/** Protobuf bytes. Sent as Uint8Array; socket.io may hand them back as an ArrayBuffer or Buffer. */
export type Binary = Uint8Array | ArrayBuffer;

export interface IOkResult {
  status: "ok";
}

export const OK: IOkResult = Object.freeze({ status: "ok" });

/**
 * Request/ack contract for socket events the client sends with `emitWithAck`.
 * `payload` is what the client emits, `result` is what the server acks with.
 * Server handlers must still validate `payload` — it is untrusted input.
 */
export interface SocketRequests {
  [EnvelopeEvent.SEND]: { payload: Binary; result: IEnvelopeSendResult };
  [EnvelopeEvent.SYNC]: { payload: Record<string, never>; result: Binary };
  [EnvelopeEvent.ACK]: { payload: Binary; result: IOkResult };
  [PeerEvent.REGISTER]: { payload: IPeerRegisterPayload; result: IOkResult };
  [PeerEvent.LIST]: { payload: IPeerListPayload; result: Binary };
  [PeerEvent.RESOLVE]: { payload: IPeerResolvePayload; result: IPeerIdentity | null };
  [PeerEvent.TRANSFER_TICKET]: { payload: IPeerTransferPayload; result: IPeerTransferTicket };
  [PeerEvent.TRANSFER_VERIFY]: { payload: IPeerTransferVerifyPayload; result: IPeerIdentity | null };
  [PeerEvent.TRANSFER_OFFER]: { payload: IPeerTransferPayload; result: IOkResult };
  [PeerEvent.TRANSFER_WITHDRAW]: { payload: IPeerTransferPayload; result: IOkResult };
  [CallEvent.ANSWER]: { payload: ICallAnswerPayload; result: ICallAnswerResult };
}

export type RequestEvent = keyof SocketRequests;
export type RequestPayload<E extends RequestEvent> = SocketRequests[E]["payload"];
export type RequestResult<E extends RequestEvent> = SocketRequests[E]["result"];
/** Request events whose ack is protobuf bytes. */
export type BinaryRequestEvent = { [E in RequestEvent]: RequestResult<E> extends Binary ? E : never }[RequestEvent];

/** Ack the server sends instead of `result` when a handler throws. */
export interface IRequestError {
  _error: unknown;
  code?: number;
}

export function isRequestError(response: unknown): response is IRequestError {
  return typeof response === "object" && response !== null && "_error" in response;
}

// --- Wire encoding -----------------------------------------------------------
//
// Requests with a codec travel as protobuf. The server answers in the format it
// was asked in: a protobuf request gets a protobuf result, while a JSON request
// (from a client built before these codecs) gets the JSON result it expects.
// Events without a codec already carry protobuf bytes (or nothing) as before.

export interface Codec<T> {
  encode(value: T): Uint8Array;
  decode(data: unknown): T;
}

function proto<S extends DescMessage, T>(
  schema: S,
  toInit: (value: T) => MessageInitShape<S>,
  fromMessage: (message: MessageShape<S>) => T,
): Codec<T> {
  return {
    encode: (value) => toBinary(schema, create(schema, toInit(value))),
    decode: (data) => fromMessage(fromBinary(schema, toBytes(data))),
  };
}

const ok = proto<typeof OkSchema, IOkResult>(
  OkSchema,
  () => ({}),
  () => OK,
);

const lookup = proto<typeof PeerLookupSchema, IPeerIdentity | null>(
  PeerLookupSchema,
  (peer) => ({ peer: peer ?? undefined }),
  ({ peer }) => (peer ? { userId: peer.userId, deviceId: peer.deviceId } : null),
);

const transfer = proto<typeof PeerTransferRequestSchema, IPeerTransferPayload>(
  PeerTransferRequestSchema,
  (value) => value,
  ({ messageId }) => ({ messageId }),
);

type RequestCodecs = {
  [E in RequestEvent]?: { payload: Codec<RequestPayload<E>>; result: Codec<RequestResult<E>> };
};

const codecs: RequestCodecs = {
  [PeerEvent.REGISTER]: {
    payload: proto(PeerRegisterRequestSchema, (value) => value, ({ peerId }) => ({ peerId })),
    result: ok,
  },
  [PeerEvent.LIST]: {
    payload: proto(PeerListRequestSchema, (value) => value, ({ conversationId }) => ({ conversationId })),
    // The peer list is already protobuf bytes (see encodePeerList).
    result: { encode: (value) => toBytes(value), decode: (data) => toBytes(data) },
  },
  [PeerEvent.RESOLVE]: {
    payload: proto(PeerResolveRequestSchema, (value) => value, ({ ticket }) => ({ ticket })),
    result: lookup,
  },
  [PeerEvent.TRANSFER_TICKET]: {
    payload: transfer,
    result: proto(PeerTransferTicketSchema, (value) => value, ({ ticket, peerId }) => ({ ticket, peerId })),
  },
  [PeerEvent.TRANSFER_VERIFY]: {
    payload: proto(PeerTransferVerifyRequestSchema, (value) => value, ({ messageId, ticket }) => ({ messageId, ticket })),
    result: lookup,
  },
  [PeerEvent.TRANSFER_OFFER]: { payload: transfer, result: ok },
  [PeerEvent.TRANSFER_WITHDRAW]: { payload: transfer, result: ok },
  [CallEvent.ANSWER]: {
    payload: proto(CallAnswerRequestSchema, (value) => value, ({ messageId }) => ({ messageId })),
    result: proto(CallAnswerResultSchema, (value) => value, ({ ok, error }) => ({ ok, error })),
  },
};

function codecFor(event: string) {
  return (codecs as Record<string, { payload: Codec<unknown>; result: Codec<unknown> } | undefined>)[event];
}

/** Client: what to emit for a request. */
export function encodeRequest<E extends RequestEvent>(event: E, payload: RequestPayload<E>): unknown {
  return codecFor(event)?.payload.encode(payload) ?? payload;
}

/** Client: the typed result from a (non-error) ack. */
export function decodeResult<E extends RequestEvent>(event: E, response: unknown): RequestResult<E> {
  const codec = codecFor(event);
  return (codec ? codec.result.decode(response) : response) as RequestResult<E>;
}

export interface DecodedRequest {
  payload: unknown;
  /** True when the request arrived as protobuf, so the result must be encoded too. */
  binary: boolean;
}

/** Server: the payload of an incoming request, decoded if it arrived as protobuf. */
export function decodeRequest(event: string, data: unknown): DecodedRequest {
  const codec = codecFor(event);
  if (codec && isBinary(data)) {
    return { payload: codec.payload.decode(data), binary: true };
  }
  return { payload: data, binary: false };
}

/** Server: the ack to send for a handler's result. */
export function encodeResult(event: string, result: unknown, binary: boolean): unknown {
  const codec = codecFor(event);
  return codec && binary ? codec.result.encode(result) : result;
}
