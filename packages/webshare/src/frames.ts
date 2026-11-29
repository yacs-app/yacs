import { create, fromBinary, toBinary, type MessageInitShape } from "@bufbuild/protobuf";
import { TransferFrameSchema, type TransferFrame } from "@yacs/dto/proto/transfer";
import { toBytes } from "@yacs/dto/bytes";

export type FrameInit = MessageInitShape<typeof TransferFrameSchema>["frame"];

export function encodeFrame(frame: FrameInit) {
  return toBinary(TransferFrameSchema, create(TransferFrameSchema, { frame }));
}

export function decodeFrame(data: unknown): TransferFrame["frame"] | undefined {
  try {
    return fromBinary(TransferFrameSchema, toBytes(data)).frame;
  } catch {
    return undefined;
  }
}
