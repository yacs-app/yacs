import { describe, expect, it } from "vitest";
import { CHUNKS_PER_REQ, CHUNK_SIZE, getBlockEnd, getByteRange, getBytesPerSecond, getTotal, slice } from "../src/chunks.js";

describe("getTotal", () => {
  it("counts chunks needed for a size", () => {
    expect(getTotal(0)).toBe(0);
    expect(getTotal(1)).toBe(1);
    expect(getTotal(CHUNK_SIZE)).toBe(1);
    expect(getTotal(CHUNK_SIZE + 1)).toBe(2);
  });
});

describe("getBlockEnd", () => {
  it("covers one block from any index, capped at the total", () => {
    expect(getBlockEnd(200, 0)).toBe(CHUNKS_PER_REQ);
    expect(getBlockEnd(200, 70)).toBe(70 + CHUNKS_PER_REQ);
    expect(getBlockEnd(200, 190)).toBe(200);
  });
});

describe("getByteRange", () => {
  it("maps chunk indexes to bytes, capped at the file size", () => {
    expect(getByteRange(0, 2, 100000)).toEqual([0, CHUNK_SIZE * 2]);
    expect(getByteRange(5, 7, CHUNK_SIZE * 6 + 3)).toEqual([CHUNK_SIZE * 5, CHUNK_SIZE * 6 + 3]);
  });
});

describe("slice", () => {
  it("splits a block into chunk-sized views", () => {
    const chunks = [...slice(new ArrayBuffer(CHUNK_SIZE * CHUNKS_PER_REQ))];
    expect(chunks).toHaveLength(CHUNKS_PER_REQ);
    expect(chunks.every((chunk) => chunk.byteLength === CHUNK_SIZE)).toBe(true);
  });

  it("does not yield empty buffers for a partial block", () => {
    const chunks = [...slice(new ArrayBuffer(CHUNK_SIZE * 2 + 10))];
    expect(chunks.map((chunk) => chunk.byteLength)).toEqual([CHUNK_SIZE, CHUNK_SIZE, 10]);
  });

  it("yields nothing for an empty buffer", () => {
    expect([...slice(new ArrayBuffer(0))]).toEqual([]);
  });
});

describe("getBytesPerSecond", () => {
  it("measures bytes over the elapsed time", () => {
    expect(getBytesPerSecond(1000, 0, 1000)).toBe(1000);
    expect(getBytesPerSecond(1000, 0, 500)).toBe(2000);
  });
});
