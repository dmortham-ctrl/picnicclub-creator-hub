import { describe, expect, it } from "vitest";
import { MCN_SOURCE, SHOPEE_SOURCE, currentSnapshot, inPriceRange, parseCount, parseMcn, parseRupiah, parseShopee, parseShopeeCount, rankingFigure, type McnItem, type ShopeeItem } from "@/lib/riset-mcn";

const ctx = { usdToIdr: 16_000, campaigns: [], now: new Date("2026-12-17T00:00:00Z") };
const item = (over: Partial<McnItem> = {}): McnItem => ({
  id: "1729382420060341472",
  title: "MAYBELLINE Superstay Matte Ink Lipstick",
  image: "https://p16-oec-sg.ibyteimg.com/tos/abc~resize-jpeg:800:800.jpeg?x-signature=1",
  price: "Rp87.407",
  sales: "102.3K",
  list: "bestsellers",
  rank: 2,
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

describe("rankings", () => {
  it("keeps each tab's figure and the rank per category", () => {
    const { rows } = parseMcn([item(), item({ category: "Beauty & Personal Care", rank: 1 }), item({ list: "toprated", sales: "92.5%", rank: 7 })], ctx);
    expect(rows).toHaveLength(1);
    expect(rows[0].raw).toEqual({
      lists: {
        bestsellers: { value: "102.3K", ranks: { All: 2, "Beauty & Personal Care": 1 } },
        toprated: { value: "92.5%", ranks: { All: 7 } },
      },
    });
  });

  it("has no sales figure for a product that is only top-rated", () => {
    const [row] = parseMcn([item({ list: "toprated", sales: "92.5%" })], ctx).rows;
    expect(row).toMatchObject({ sold_month_est: null, sold_period: null, period: null });
  });

  it("shows only the newest delivery, keeping saved products without their old rank", () => {
    const row = (id: string, source: string, at: string) => ({ id, source, last_scraped_at: at, lists: { bestsellers: { value: "1", ranks: { All: 1 } } } });
    const rows = [row("new", MCN_SOURCE, "2026-12-18"), row("old", MCN_SOURCE, "2026-12-17"), row("saved", MCN_SOURCE, "2026-12-17"), row("shopee", "apify", "2026-12-19")];
    const shown = currentSnapshot(rows, new Set(["saved"]));
    expect(shown.map((r) => r.id)).toEqual(["new", "saved"]);
    expect(shown[1].lists).toBeNull();
    expect(currentSnapshot([rows[3]], new Set())).toHaveLength(1);
  });
});

describe("bait prices", () => {
  it("keeps a bestseller listed under Rp1.000 but drops placeholders", () => {
    const rows = parseMcn([item({ price: "Rp100" }), item({ id: "1729383306180430999", price: "Rp999.999" }), item({ id: "1729383306180430998", title: "Paket alat kuku jangan dibeli" })], ctx);
    expect(rows.rows.map((row) => row.price_idr)).toEqual([100]);
    expect(rows.skipped).toBe(2);
  });
});

const shopee = (over: Partial<ShopeeItem> = {}): ShopeeItem => ({
  id: "2685818534",
  shopId: "3343006",
  title: "My Baby Minyak Telon Plus 8 Jam Anti Nyamuk",
  image: "id-11134211-82250-mjur9p697zep75",
  price: "1597500000",
  sold: "148470",
  value: "148,5RB",
  rate: "0,5%",
  shop: "Clodistore Official Shop",
  rating: 4.914740933680625,
  reviews: 617681,
  list: "terlaris",
  rank: 3,
  category: "Semua",
  ...over,
});

describe("TikTok sub-categories", () => {
  it("files their rankings under category/sub-category", () => {
    const beauty = "Beauty & Personal Care";
    const [row] = parseMcn([item({ category: beauty, rank: 4 }), item({ category: beauty, sub: "Makeup", rank: 1 })], ctx).rows;
    expect(row.raw).toMatchObject({ lists: { bestsellers: { ranks: { [beauty]: 4, [`${beauty}/Makeup`]: 1 } } } });
    expect(row.category).toContain("Kecantikan");
  });
});

describe("parseShopee", () => {
  it("turns the two leaderboards into one row", () => {
    const { rows } = parseShopee([shopee(), shopee({ category: "Ibu & Bayi", rank: 1 }), shopee({ list: "naik", sold: "8913", value: "8,9RB", rank: 11 })], ctx);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      platform: "shopee",
      source: SHOPEE_SOURCE,
      price_idr: 15975,
      sold_month_est: 148470,
      commission_percent: 0.5,
      rating: 4.91,
      product_url: "https://shopee.co.id/product/3343006/2685818534",
      image_url: "https://down-id.img.susercontent.com/file/id-11134211-82250-mjur9p697zep75",
    });
    expect(rows[0].raw).toEqual({
      lists: { terlaris: { value: "148,5RB", ranks: { Semua: 3, "Ibu & Bayi": 1 } }, naik: { value: "8,9RB", ranks: { Semua: 11 } } },
    });
  });

  it("keeps each platform's ranking apart and takes the monthly total from all platforms", () => {
    const [row] = parseShopee([shopee(), shopee({ channel: "live", sold: "900", value: "900", rank: 1 })], ctx).rows;
    expect(row.sold_month_est).toBe(148470);
    expect(row.raw).toEqual({ lists: { terlaris: { value: "148,5RB", ranks: { Semua: 3 } }, "terlaris@live": { value: "900", ranks: { Semua: 1 } } } });
    const [liveOnly] = parseShopee([shopee({ channel: "live", sold: "900" })], ctx).rows;
    expect(liveOnly.sold_month_est).toBeNull();
  });

  it("reads the leaderboard's figures", () => {
    expect(parseShopeeCount("8,9RB")).toBe(8_900);
    expect(parseShopeeCount("148,5RB")).toBe(148_500);
    expect(parseShopeeCount("1,2JT")).toBe(1_200_000);
    expect(parseShopeeCount("950")).toBe(950);
    expect(parseShopeeCount(null)).toBe(0);
  });

  it("orders each dashboard's figures as numbers", () => {
    expect(rankingFigure("tiktok", "102.3K")).toBe(102_300);
    expect(rankingFigure("tiktok", "92.5%")).toBe(92.5);
    expect(rankingFigure("shopee", "24,1RB")).toBe(24_100);
    expect(rankingFigure("tiktok", null)).toBe(0);
  });

  it("splits prices the way the dashboard's filter does", () => {
    expect(inPriceRange(75_000, "0-75")).toBe(true);
    expect(inPriceRange(75_000, "75-150")).toBe(false);
    expect(inPriceRange(250_000, "200")).toBe(true);
    expect(inPriceRange(null, "0-75")).toBe(false);
    expect(inPriceRange(null, "")).toBe(true);
  });

  it("does not call a sales increase a monthly total", () => {
    const [row] = parseShopee([shopee({ list: "naik", sold: "8913" })], ctx).rows;
    expect(row).toMatchObject({ sold_month_est: null, sold_period: null, revenue_month_est_idr: null });
  });

  it("keeps the newest delivery of each dashboard", () => {
    const row = (id: string, source: string, at: string) => ({ id, source, last_scraped_at: at, lists: null });
    const rows = [row("tt", MCN_SOURCE, "2026-12-17"), row("sp", SHOPEE_SOURCE, "2026-12-18"), row("sp-old", SHOPEE_SOURCE, "2026-12-17"), row("apify", "gio21/shopee-scraper", "2026-12-19")];
    expect(currentSnapshot(rows, new Set()).map((r) => r.id)).toEqual(["tt", "sp"]);
  });
});
