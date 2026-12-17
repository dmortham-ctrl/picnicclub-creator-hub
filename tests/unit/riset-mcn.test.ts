import { describe, expect, it } from "vitest";
import { MCN_SOURCE, parseCount, parseMcn, parseRupiah, type McnItem } from "@/lib/riset-mcn";

const ctx = { usdToIdr: 16_000, campaigns: [], now: new Date("2026-12-17T00:00:00Z") };
const item = (over: Partial<McnItem> = {}): McnItem => ({
  id: "1729382420060341472",
  title: "MAYBELLINE Superstay Matte Ink Lipstick",
  image: "https://p16-oec-sg.ibyteimg.com/tos/abc~resize-jpeg:800:800.jpeg?x-signature=1",
  price: "Rp87.407",
  sales: "102.3K",
  list: "bestsellers",
  rate: "800",
  shop: "Maybelline Indonesia",
  shopId: "7494048773396071648",
  category: "All",
  ...over,
});

describe("dashboard numbers", () => {
  it("reads counts and rupiah as written", () => {
    expect(parseCount("485.7K")).toBe(485_700);
    expect(parseCount("1.2M")).toBe(1_200_000);
    expect(parseCount("950")).toBe(950);
    expect(parseCount("92.5%")).toBeNull();
    expect(parseRupiah("Rp87.407")).toBe(87_407);
    expect(parseRupiah("Rp1.000 - Rp2.000")).toBe(1_000);
    expect(parseRupiah(null)).toBeNull();
  });
});

describe("parseMcn", () => {
  it("builds a row with monthly sales and commission", () => {
    const [row] = parseMcn([item()], ctx).rows;
    expect(row).toMatchObject({ source: MCN_SOURCE, sold_month_est: 102_300, commission_percent: 8, price_idr: 87_407, period: "last30Day", growth_percent: null });
    expect(row.revenue_month_est_idr).toBe(87_407 * 102_300);
    expect(row.image_url).not.toContain("?");
  });

  it("merges both lists into one product and measures this week against the month", () => {
    const { rows } = parseMcn([item({ sales: "3000" }), item({ sales: "1400", list: "trending" })], ctx);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ sold_month_est: 3000, growth_percent: 100 });
  });

  it("scales a week to a month when that is all there is", () => {
    const [row] = parseMcn([item({ sales: "700", list: "trending" })], ctx).rows;
    expect(row).toMatchObject({ period: "last7Day", sold_period: 700, sold_month_est: 3000 });
  });

  it("takes the category from the tab", () => {
    const [row] = parseMcn([item({ category: "Modest Fashion", title: "Barang tanpa kata kunci" })], ctx).rows;
    expect(row.category).toBe("Fashion Muslim");
  });

  it("drops placeholders and unreadable lines", () => {
    const { rows, skipped } = parseMcn([item({ price: "Rp999.999" }), item({ id: "abc" })], ctx);
    expect(rows).toHaveLength(0);
    expect(skipped).toBe(2);
  });
});
