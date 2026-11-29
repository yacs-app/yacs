import { describe, expect, it } from "vitest";
import { CodecError, toBytes } from "../src/bytes.js";
import {
  decodeEnvelope,
  decodeEnvelopeAck,
  decodeEnvelopeBatch,
  decodeEnvelopeSend,
  encodeEnvelope,
  encodeEnvelopeAck,
  encodeEnvelopeBatch,
  encodeEnvelopeSend,
  type AnyEnvelope,
  type DeleteEnvelope,
  type IEnvelopeMessage,
  type IEnvelopeParent,
  type MessageEnvelope,
  type StatusEnvelope,
} from "../src/envelope/index.js";
import { decodePeerFrame, decodePeerList, encodePeerFrame, encodePeerList, type IPeerList } from "../src/peer/index.js";

// `Required<>` makes these fixtures fail to compile when a field is added to the
// interface, so every field is forced through the round-trip below.
const parent: Required<IEnvelopeParent> = { _id: "p1", text: "quoted" };

const fullMessage: Required<IEnvelopeMessage> = {
  _id: "m1",
  text: "hello",
  type: "image",
  status: 2,
  createdAt: "2026-01-02T03:04:05.000Z",
  parent,
  file: "file.png",
  thumb: "thumb.png",
  mime: "image/png",
  size: 1234,
  userId: "u1",
  conversationId: "c1",
};

const base = { conversationId: "c1", from: "u1", createdAt: "2026-01-02T03:04:05.000Z" };
const message: MessageEnvelope = { ...base, id: "m1", kind: "message", payload: fullMessage };
const status: StatusEnvelope = { ...base, id: "s1", kind: "status", payload: { messages: ["m1", "m2"], status: 3 } };
const removal: DeleteEnvelope = { ...base, id: "d1", kind: "delete", payload: { messages: ["m1"] } };

describe("envelope codec", () => {
  it.each<AnyEnvelope>([message, status, removal])("round-trips a $kind envelope", (envelope) => {
    expect(decodeEnvelope(encodeEnvelope(envelope))).toEqual(envelope);
  });

  it("round-trips a minimal message without optional fields", () => {
    const minimal: MessageEnvelope = {
      ...message,
      payload: { _id: "m1", text: "", type: "message", createdAt: base.createdAt },
    };
    expect(decodeEnvelope(encodeEnvelope(minimal)).payload).toEqual({
      ...minimal.payload,
      status: undefined,
      parent: undefined,
      file: undefined,
      thumb: undefined,
      mime: undefined,
      size: undefined,
      userId: undefined,
      conversationId: undefined,
    });
  });

  it("serialises Date values as ISO strings", () => {
    const createdAt = new Date("2026-05-06T07:08:09.000Z");
    const envelope = { ...status, createdAt: createdAt as unknown as string };
    expect(decodeEnvelope(encodeEnvelope(envelope)).createdAt).toBe(createdAt.toISOString());
  });

  it("rejects a message with an unknown type", () => {
    const bad = { ...message, payload: { ...fullMessage, type: "video" } } as unknown as AnyEnvelope;
    expect(() => encodeEnvelope(bad)).toThrow(CodecError);
  });

  it("separates invalid envelopes in a batch instead of failing it", () => {
    const bad = { ...message, id: "bad", payload: { ...fullMessage, type: "video" } } as unknown as AnyEnvelope;
    const { data, invalid } = encodeEnvelopeBatch([message, bad, status]);
    expect(invalid).toEqual(["bad"]);
    expect(decodeEnvelopeBatch(data)).toEqual({ envelopes: [message, status], invalid: [] });
  });

  it("round-trips a send request", () => {
    const payload = { envelope: message, delivered: ["dev1", "dev2"] };
    expect(decodeEnvelopeSend(encodeEnvelopeSend(payload))).toEqual(payload);
  });

  it("round-trips acks", () => {
    expect(decodeEnvelopeAck(encodeEnvelopeAck(["a", "b"]))).toEqual(["a", "b"]);
  });
});

describe("peer codec", () => {
  it("round-trips a peer list", () => {
    const list: IPeerList = {
      devices: [{ userId: "u1", deviceId: "d1" }],
      peers: [{ userId: "u2", deviceId: "d2", peerId: "p2", ticket: "t2" }],
    };
    expect(decodePeerList(encodePeerList(list))).toEqual(list);
  });

  it("round-trips an envelope frame with media", () => {
    const frame = { kind: "envelope" as const, envelope: message, ticket: "t", media: new Uint8Array([1, 2, 3]) };
    expect(decodePeerFrame(encodePeerFrame(frame))).toEqual(frame);
  });

  it("drops empty media from an envelope frame", () => {
    const decoded = decodePeerFrame(encodePeerFrame({ kind: "envelope", envelope: status, ticket: "t" }));
    expect(decoded).toEqual({ kind: "envelope", envelope: status, ticket: "t", media: undefined });
  });

  it("round-trips an ack frame", () => {
    expect(decodePeerFrame(encodePeerFrame({ kind: "ack", id: "m1" }))).toEqual({ kind: "ack", id: "m1" });
  });
});

describe("toBytes", () => {
  it("accepts ArrayBuffer and typed-array views", () => {
    const bytes = new Uint8Array([1, 2, 3, 4]);
    expect(toBytes(bytes.buffer)).toEqual(bytes);
    expect(toBytes(new DataView(bytes.buffer, 1, 2))).toEqual(new Uint8Array([2, 3]));
  });

  it("rejects non-binary input", () => {
    expect(() => toBytes("nope")).toThrow(CodecError);
  });
});
