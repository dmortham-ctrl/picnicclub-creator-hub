import { describe, expect, it } from "vitest";
import { demandPerProduct, keywordSearchUrl, parseKeywords, parseWhole, sortKeywords, type KeywordItem } from "@/lib/riset-trending";

const item = (over: Partial<KeywordItem> = {}): KeywordItem => ({
  id: "7452201074748327686",
  name: "# Celelengan Target Premium Anak-anak Koin",
  level1: "Perlengkapan Rumah Tangga",
  level2: "Dekorasi Rumah",
  level3: "Celengan",
  searchVolume: "3.786",
  activeProducts: "287",
  source: "Tren global",
  tags: [],
  images: ["https://p16-oec-va.ibyteimg.com/a", "https://p16-oec-va.ibyteimg.com/b", "https://p16-oec-va.ibyteimg.com/c", "https://p16-oec-va.ibyteimg.com/d"],
  ...over,
});

describe("parseWhole", () => {
  it("reads Indonesian digit grouping", () => {
    expect(parseWhole("3.786")).toBe(3786);
    expect(parseWhole("287")).toBe(287);
    expect(parseWhole("12.345.678")).toBe(12345678);
    expect(parseWhole(42)).toBe(42);
    expect(parseWhole(null)).toBe(0);
    expect(parseWhole("-")).toBe(0);
  });
});

describe("parseKeywords", () => {
  it("builds a row, dropping the # and keeping three pictures", () => {
    const [row] = parseKeywords([item()]).rows;
    expect(row).toMatchObject({ keyword: "Celelengan Target Premium Anak-anak Koin", category: "Perlengkapan Rumah Tangga", leaf: "Celengan", search_volume: 3786, active_products: 287, rank: 1, source: "Tren global" });
    expect(row.images).toHaveLength(3);
  });

  it("skips repeats and unreadable lines", () => {
    const parsed = parseKeywords([item({ id: "1", name: "# a" }), item({ id: "1", name: "# a lagi" }), item({ id: "", name: "# b" }), item({ id: "3", name: "#  " }), item({ id: "2", name: "# c" })]);
    expect(parsed.rows.map((row) => row.id)).toEqual(["1", "2"]);
    expect(parsed.skipped).toBe(3);
  });

  it("ranks by searches, keeping the page's order for equal figures", () => {
    const parsed = parseKeywords([
      item({ id: "1", name: "# kecil", searchVolume: "3.700" }),
      item({ id: "2", name: "# besar", searchVolume: "12.882" }),
      item({ id: "3", name: "# kembar a", searchVolume: "3.700" }),
      item({ id: "4", name: "# kembar b", searchVolume: "3.700" }),
    ]);
    expect(parsed.rows.map((row) => [row.id, row.rank])).toEqual([["2", 1], ["1", 2], ["3", 3], ["4", 4]]);
  });

  it("keeps each badge once and ignores pictures that are not https", () => {
    const [row] = parseKeywords([item({ tags: ["Pencarian teratas", "Pencarian teratas", " "], images: ["http://x/a.jpg", "https://x/b.jpg"] })]).rows;
    expect(row.tags).toEqual(["Pencarian teratas"]);
    expect(row.images).toEqual(["https://x/b.jpg"]);
  });
});

describe("sorting", () => {
  const rows = parseKeywords([
    item({ id: "1", name: "# banyak dicari", searchVolume: "9.000", activeProducts: "900" }),
    item({ id: "2", name: "# sepi saingan", searchVolume: "4.000", activeProducts: "10" }),
    item({ id: "3", name: "# tanpa produk", searchVolume: "3.600", activeProducts: "0" }),
  ]).rows;

  it("puts the most searched first by default", () => {
    expect(sortKeywords(rows, "search").map((row) => row.id)).toEqual(["1", "2", "3"]);
  });
  it("puts the least competition first", () => {
    expect(sortKeywords(rows, "competition").map((row) => row.id)).toEqual(["3", "2", "1"]);
  });
  it("puts the most searches per product first, treating no products as one", () => {
    expect(sortKeywords(rows, "demand").map((row) => row.id)).toEqual(["3", "2", "1"]);
    expect(demandPerProduct(rows[2])).toBe(3600);
  });
});

it("links a keyword to a Tokopedia search", () => {
  expect(keywordSearchUrl("tas selempang")).toBe("https://www.tokopedia.com/search?q=tas+selempang");
});
