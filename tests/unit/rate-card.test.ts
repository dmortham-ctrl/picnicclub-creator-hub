import { describe, expect, it } from "vitest";
import { ratePackages, ratePrice } from "@/lib/rate-card";

describe("rate card", () => {
  it("reproduces the real card it was calibrated on", () => {
    const { price } = ratePrice(1048, 860_000_000);
    expect(price).toBe(3_000_000);
    expect(ratePackages(price)).toEqual({ two: 5_500_000, four: 8_500_000, revisions: 600_000 });
  });
  it("prices the examples agreed with the agency", () => {
    expect(ratePrice(1058, 976_000_000).price).toBe(3_250_000);
    expect(ratePrice(578, 300_000_000).price).toBe(1_000_000);
    expect(ratePackages(3_250_000)).toEqual({ two: 6_000_000, four: 9_250_000, revisions: 650_000 });
    expect(ratePackages(1_000_000)).toEqual({ two: 1_850_000, four: 2_850_000, revisions: 200_000 });
  });
  it("rounds small prices down to Rp50.000", () => {
    expect(ratePrice(578, 0).price).toBe(150_000);
    expect(ratePrice(1000, 100_000_000).price).toBe(500_000);
  });
});
