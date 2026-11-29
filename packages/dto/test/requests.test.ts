import { describe, expect, it } from "vitest";
import { CallEvent, EnvelopeEvent, PeerEvent } from "../src/events.js";
import {
  decodeRequest,
  decodeResult,
  encodeRequest,
  encodeResult,
  OK,
  type RequestEvent,
  type RequestPayload,
  type RequestResult,
} from "../src/requests.js";

// Client encodes → server decodes and answers → client decodes.
function roundTrip<E extends RequestEvent>(event: E, payload: RequestPayload<E>, result: RequestResult<E>) {
  const sent = encodeRequest(event, payload);
  const received = decodeRequest(event, sent);
  const ack = encodeResult(event, result, received.binary);
  return { sent, received, decoded: decodeResult(event, ack) };
}

describe("socket request codecs", () => {
  const identity = { userId: "u1", deviceId: "d1" };

  it.each([
    [PeerEvent.REGISTER, { peerId: "p1" }, OK],
    [PeerEvent.RESOLVE, { ticket: "t" }, identity],
    [PeerEvent.RESOLVE, { ticket: "t" }, null],
    [PeerEvent.TRANSFER_TICKET, { messageId: "m1" }, { ticket: "t", peerId: "p2" }],
    [PeerEvent.TRANSFER_TICKET, { messageId: "m1" }, { ticket: "t", peerId: undefined }],
    [PeerEvent.TRANSFER_VERIFY, { messageId: "m1", ticket: "t" }, identity],
    [PeerEvent.TRANSFER_VERIFY, { messageId: "m1", ticket: "t" }, null],
    [PeerEvent.TRANSFER_OFFER, { messageId: "m1" }, OK],
    [PeerEvent.TRANSFER_WITHDRAW, { messageId: "m1" }, OK],
    [CallEvent.ANSWER, { messageId: "m1" }, { ok: true, error: undefined }],
    [CallEvent.ANSWER, { messageId: "m1" }, { ok: false, error: "gone" }],
  ] as const)("%s sends protobuf and gets the result back", (event, payload, result) => {
    const { sent, received, decoded } = roundTrip(event as RequestEvent, payload as never, result as never);
    expect(sent).toBeInstanceOf(Uint8Array);
    expect(received).toEqual({ payload, binary: true });
    expect(decoded).toEqual(result);
  });

  it("passes peer-list bytes through", () => {
    const bytes = new Uint8Array([1, 2, 3]);
    const { decoded } = roundTrip(PeerEvent.LIST, { conversationId: "c1" }, bytes);
    expect(decoded).toEqual(bytes);
  });

  it("answers a JSON request (older client) with a JSON result", () => {
    const legacy = { messageId: "m1", ticket: "t" };
    const received = decodeRequest(PeerEvent.TRANSFER_VERIFY, legacy);
    expect(received).toEqual({ payload: legacy, binary: false });
    expect(encodeResult(PeerEvent.TRANSFER_VERIFY, identity, received.binary)).toBe(identity);
  });

  it("leaves events without a codec unchanged", () => {
    const bytes = new Uint8Array([9]);
    expect(encodeRequest(EnvelopeEvent.SEND, bytes)).toBe(bytes);
    expect(decodeRequest(EnvelopeEvent.ACK, bytes)).toEqual({ payload: bytes, binary: false });
    const result = { status: "ok" as const, stored: true };
    expect(encodeResult(EnvelopeEvent.SEND, result, false)).toBe(result);
    expect(decodeResult(EnvelopeEvent.SEND, result)).toBe(result);
  });

  it("accepts results delivered as an ArrayBuffer", () => {
    const ack = encodeResult(PeerEvent.RESOLVE, identity, true) as Uint8Array;
    const buffer = ack.buffer.slice(ack.byteOffset, ack.byteOffset + ack.byteLength);
    expect(decodeResult(PeerEvent.RESOLVE, buffer)).toEqual(identity);
  });
});
