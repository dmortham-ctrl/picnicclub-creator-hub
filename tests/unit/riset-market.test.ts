import { describe, expect, it } from "vitest";
import { MARKET_TOP, parseMarket, parseSold, sortMarket, type MarketItem } from "@/lib/riset-market";

const item = (over: Partial<MarketItem>): MarketItem => ({
  id: "1733106047384979379",
  title: "Karpet Mobil",
  image: "https://p16.example.com/a.jpeg?x-expires=1&x-signature=abc",
  floor: "Rp768.000",
  ceil: "Rp2.707.000",
  sold: "1.876 sold",
  rate: "1000",
  earn: "Earn Rp76.800",
  shop: "Xmate",
  rating: 4.9,
  category: "Automotive & Motorcycle",
  ...over,
});

describe("parseSold", () => {
  it("reads Indonesian figures", () => {
    expect(parseSold("1.876 sold")).toBe(1876);
    expect(parseSold("25,0RB sold")).toBe(25000);
    expect(parseSold("318,1RB sold")).toBe(318100);
    expect(parseSold("1,2JT sold")).toBe(1_200_000);
    expect(parseSold("950 sold")).toBe(950);
  });
  it("reads English style suffixes and rejects the rest", () => {
    expect(parseSold("1.2K sold")).toBe(1200);
    expect(parseSold("3M")).toBe(3_000_000);
    expect(parseSold("banyak")).toBeNull();
    expect(parseSold(null)).toBeNull();
  });
});

describe("parseMarket", () => {
  it("fills a row from a card", () => {
    const { rows, skipped } = parseMarket([item({})]);
    expect(skipped).toBe(0);
    expect(rows[0]).toMatchObject({ category: "Otomotif & Motor", price_idr: 768000, price_max_idr: 2707000, sold_total: 1876, commission_percent: 10, earn_idr: 76800, rating: 4.9, rank: 1, image_url: "https://p16.example.com/a.jpeg" });
  });

  it("drops categories that already have a ranking, repeats and unreadable cards", () => {
    const { rows, skipped } = parseMarket([
      item({}),
      item({}),
      item({ id: "1733106047384979380", category: "Home Supplies" }),
      item({ id: "12", title: "x" }),
      item({ id: "1733106047384979381", title: " " }),
    ]);
    expect(rows).toHaveLength(1);
    expect(skipped).toBe(4);
  });

  it("ranks by total sold within each category and keeps the best", () => {
    const many = Array.from({ length: MARKET_TOP + 5 }, (_, i) => item({ id: `17331060473${String(10000000 + i)}`, title: `Produk ${i}`, sold: `${i + 1} sold` }));
    const other = item({ id: "1733106047384978000", category: "Shoes", sold: "10 sold" });
    const { rows } = parseMarket([...many, other]);
    const auto = rows.filter((row) => row.category === "Otomotif & Motor");
    expect(auto).toHaveLength(MARKET_TOP);
    expect(auto[0]).toMatchObject({ title: `Produk ${MARKET_TOP + 4}`, rank: 1 });
    expect(rows.find((row) => row.category === "Sepatu")?.rank).toBe(1);
  });
});

describe("sortMarket", () => {
  const rows = [
    { sold_total: 10, commission_percent: 5, price_idr: 300, rank: 2 },
    { sold_total: 99, commission_percent: 2, price_idr: 900, rank: 1 },
    { sold_total: 50, commission_percent: 9, price_idr: null, rank: 3 },
  ];
  it("orders by each key", () => {
    expect(sortMarket(rows, "sold").map((r) => r.rank)).toEqual([1, 3, 2]);
    expect(sortMarket(rows, "commission").map((r) => r.rank)).toEqual([3, 2, 1]);
    expect(sortMarket(rows, "price").map((r) => r.rank)).toEqual([2, 1, 3]);
  });
});
