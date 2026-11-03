export const CHUNK_SIZE = 16000;
export const CHUNKS_PER_REQ = 64;

export function getTotal(size: number) {
  return Math.ceil(size / CHUNK_SIZE);
}

export function getBlockEnd(total: number, index: number) {
  return Math.min(index + CHUNKS_PER_REQ, total);
}

export function getByteRange(index: number, end: number, size: number): [number, number] {
  return [index * CHUNK_SIZE, Math.min(end * CHUNK_SIZE, size)];
}

export function* slice(buffer: ArrayBuffer) {
  const length = buffer.byteLength;
  for (let begin = 0; begin < length; begin += CHUNK_SIZE) {
    yield new Uint8Array(buffer, begin, Math.min(CHUNK_SIZE, length - begin));
  }
}

export function getBytesPerSecond(bytes: number, start: number, finish: number) {
  return bytes / (Math.max(finish - start, 1) / 1000);
}
