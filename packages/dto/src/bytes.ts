export class CodecError extends Error {}

export function isBinary(data: unknown): data is Uint8Array | ArrayBuffer | ArrayBufferView {
  return data instanceof ArrayBuffer || ArrayBuffer.isView(data);
}

/** Normalises the binary shapes socket.io and peerjs hand us into a Uint8Array view. */
export function toBytes(data: unknown): Uint8Array {
  if (data instanceof Uint8Array) {
    return data;
  }
  if (data instanceof ArrayBuffer) {
    return new Uint8Array(data);
  }
  if (ArrayBuffer.isView(data)) {
    return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  }
  throw new CodecError("Expected binary data");
}
