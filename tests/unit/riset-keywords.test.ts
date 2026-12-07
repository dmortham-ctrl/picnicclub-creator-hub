import { describe, expect, it } from "vitest";
import { ROTATION_KEYWORDS, dailyPool, pickKeywords } from "@/lib/riset-keywords";

describe("daily keywords", () => {
  it("takes a different keyword every day and wraps around", () => {
    const pool = ["a", "b", "c"];
    expect([0, 1, 2, 3].map((run) => pickKeywords(pool, 1, run)[0])).toEqual(["a", "b", "c", "a"]);
    expect(pickKeywords(pool, 1, -1)).toEqual(["c"]);
    expect(pickKeywords(pool, 1, 0, 1)).toEqual(["b"]);
  });

  it("gives a saved niche every seventh slot, not every day", () => {
    const pool = dailyPool(["fashion pria"]);
    const slots = pool.flatMap((keyword, i) => (keyword === "fashion pria" ? [i] : []));
    expect(slots[0]).toBe(6);
    expect(slots[1] - slots[0]).toBe(7);
    expect(pool[0]).toBe(ROTATION_KEYWORDS[0]);
  });

  it("keeps every niche in the cycle", () => {
    expect(dailyPool(["x", "y", "z"], ["a", "b", "c", "d", "e", "f"])).toEqual(["a", "b", "c", "d", "e", "f", "x", "y", "z"]);
    expect(dailyPool([], ["a"])).toEqual(["a"]);
  });
});
