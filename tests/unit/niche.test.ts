import { describe, expect, it } from "vitest";
import { nicheOf } from "@/lib/niche";
import { compact, rupiah } from "@/lib/format";

describe("nicheOf", () => {
  it("merges the spellings members typed", () => {
    expect(nicheOf("FASHION")).toBe("Fashion");
    expect(nicheOf("Fashion ( celana dalam pria )")).toBe("Fashion");
    expect(nicheOf("Home&living")).toBe("Home Living");
    expect(nicheOf("Elektronik & Aksesoris")).toBe("Elektronik & Gadget");
    expect(nicheOf("Food and beverage")).toBe("Makanan & Minuman");
    expect(nicheOf("mom and baby")).toBe("Ibu & Anak");
  });
  it("puts the rest under Lainnya", () => {
    expect(nicheOf("Random")).toBe("Lainnya");
    expect(nicheOf("Lifestyle")).toBe("Lainnya");
    expect(nicheOf("")).toBe("Lainnya");
    expect(nicheOf(undefined)).toBe("Lainnya");
  });
});

describe("number formats", () => {
  it("shortens big numbers the Indonesian way", () => {
    expect(compact(428800)).toBe("428,8 rb");
    expect(compact(1250000)).toBe("1,3 jt");
    expect(compact(2874269469)).toBe("2,9 M");
    expect(compact(950)).toBe("950");
    expect(rupiah(744640142)).toBe("Rp 744,6 jt");
    expect(rupiah(50000)).toBe("Rp 50.000");
  });
});
