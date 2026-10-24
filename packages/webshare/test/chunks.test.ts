import { describe, expect, it } from "vitest";
import { CHUNKS_PER_REQ, CHUNK_SIZE, getBlock, getBytesPerSecond, getTotal, isLastInBlock, slice } from "../src/chunks.js";

const BLOCK_SIZE = CHUNK_SIZE * CHUNKS_PER_REQ;

describe("getTotal", () => {
  it("counts chunks needed for a size", () => {
    expect(getTotal(0)).toBe(0);
    expect(getTotal(1)).toBe(1);
    expect(getTotal(CHUNK_SIZE)).toBe(1);
    expect(getTotal(CHUNK_SIZE + 1)).toBe(2);
  });
});

describe("getBlock", () => {
  it("returns the byte range of the block starting at a chunk index", () => {
    expect(getBlock(0)).toEqual([0, BLOCK_SIZE]);
    expect(getBlock(CHUNKS_PER_REQ)).toEqual([BLOCK_SIZE, BLOCK_SIZE * 2]);
  });
});

describe("slice", () => {
  it("splits a full block into chunk-sized buffers", () => {
    const chunks = [...slice(new ArrayBuffer(BLOCK_SIZE))];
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

describe("isLastInBlock", () => {
  it("is true at block boundaries and at the final chunk", () => {
    expect(isLastInBlock(200, CHUNKS_PER_REQ)).toBe(true);
    expect(isLastInBlock(200, CHUNKS_PER_REQ - 1)).toBe(false);
    expect(isLastInBlock(200, 200)).toBe(true);
  });
});

describe("getBytesPerSecond", () => {
  it("measures one block over the elapsed time", () => {
    expect(getBytesPerSecond(0, 1000)).toBe(BLOCK_SIZE);
    expect(getBytesPerSecond(0, 500)).toBe(BLOCK_SIZE * 2);
  });
});
