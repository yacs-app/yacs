import { describe, expect, it } from "vitest";
import { humanFileSize } from "@yacs/utils/format";

describe("humanFileSize", () => {
  it("keeps bytes below one kilobyte", () => {
    expect(humanFileSize(0)).toBe("0 B");
    expect(humanFileSize(1023)).toBe("1023 B");
  });

  it("scales to larger units with one decimal", () => {
    expect(humanFileSize(1024)).toBe("1.0 kB");
    expect(humanFileSize(1.5 * 1024 * 1024)).toBe("1.5 MB");
    expect(humanFileSize(3 * 1024 ** 3)).toBe("3.0 GB");
  });
});
