import { create, fromBinary, toBinary, type MessageInitShape } from "@bufbuild/protobuf";
import { PeerFrameSchema, PeerListSchema } from "@yacs/dto/proto/peer";
import { CodecError, toBytes } from "../bytes.js";
import { envelopeFromProto, envelopeToProto } from "../envelope/codec.js";
import type { IPeerFrame, IPeerList } from "./types.js";

export function encodePeerList({ devices, peers }: IPeerList) {
  return toBinary(PeerListSchema, create(PeerListSchema, { devices, peers }));
}

export function decodePeerList(data: unknown): IPeerList {
  const list = fromBinary(PeerListSchema, toBytes(data));
  return {
    devices: list.devices.map(({ userId, deviceId }) => ({ userId, deviceId })),
    peers: list.peers.map(({ userId, deviceId, peerId, ticket }) => ({ userId, deviceId, peerId, ticket })),
  };
}

export function encodePeerFrame(frame: IPeerFrame) {
  const init: MessageInitShape<typeof PeerFrameSchema> =
    frame.kind === "ack"
      ? { frame: { case: "ack", value: { id: frame.id } } }
      : {
          frame: {
            case: "envelope",
            value: { envelope: envelopeToProto(frame.envelope), ticket: frame.ticket, media: frame.media ?? new Uint8Array() },
          },
        };
  return toBinary(PeerFrameSchema, create(PeerFrameSchema, init));
}

export function decodePeerFrame(data: unknown): IPeerFrame {
  const { frame } = fromBinary(PeerFrameSchema, toBytes(data));
  switch (frame.case) {
    case "ack":
      return { kind: "ack", id: frame.value.id };
    case "envelope": {
      const { envelope, ticket, media } = frame.value;
      if (!envelope) {
        throw new CodecError("Missing envelope");
      }
      return { kind: "envelope", envelope: envelopeFromProto(envelope), ticket, media: media.byteLength ? media : undefined };
    }
    default:
      throw new CodecError("Empty peer frame");
  }
}
