import { describe, expect, it } from "vitest";
import { isThinMinisite } from "@/lib/seo";

describe("isThinMinisite", () => {
  it("hides a page with no bio and no link", () => {
    expect(isThinMinisite({ bio: "", owner_id: "u1" }, 0)).toBe(true);
    expect(isThinMinisite({ bio: "  " }, 0)).toBe(true);
  });

  it("hides an unclaimed page that only has its first link", () => {
    expect(isThinMinisite({}, 1)).toBe(true);
  });

  it("keeps a page with a bio, an owner's link or several links", () => {
    expect(isThinMinisite({ bio: "Rekomendasi produk" }, 0)).toBe(false);
    expect(isThinMinisite({ owner_id: "u1" }, 1)).toBe(false);
    expect(isThinMinisite({}, 2)).toBe(false);
  });
});
