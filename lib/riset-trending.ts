/**
 * Trending keywords from TikTok Shop Seller Center (Produk > Produk potensial > Kata kunci trending). The page is
 * read in the admin's browser by scripts/keyword-collect.js, which hands over one raw item per keyword.
 */

import { tiktokShopSearchUrl } from "@/lib/product-link";

export const KEYWORD_ORIGIN = "https://seller-id.tokopedia.com";

/** One keyword as the collector reads it from the page. */
export type KeywordItem = {
  id: string;
  name: string;
  level1?: string | null;
  level2?: string | null;
  level3?: string | null;
  /** "3.786": Indonesian digit grouping. */
  searchVolume?: string | number | null;
  activeProducts?: string | number | null;
  source?: string | null;
  tags?: string[] | null;
  images?: string[] | null;
};

/** A row of public.research_keywords. */
export type Keyword = {
  id: string;
  keyword: string;
  category: string | null;
  subcategory: string | null;
  leaf: string | null;
  source: string | null;
  tags: string[];
  search_volume: number;
  active_products: number;
  rank: number;
  images: string[];
};

const MAX_IMAGES = 3;

/** "3.786" -> 3786, "287" -> 287, 12 -> 12. Anything unreadable is 0. */
export function parseWhole(value: string | number | null | undefined): number {
  if (typeof value === "number") return Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
  const digits = (value ?? "").replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
}

const clean = (value: string | null | undefined) => (value ?? "").replace(/\s+/g, " ").trim() || null;

/**
 * Ranked by how often each keyword is searched. The page only orders that way within each source, so the order
 * is made here; keywords with equal figures keep the page's order, and one seen twice keeps its first place.
 */
export function parseKeywords(items: KeywordItem[]): { rows: Keyword[]; skipped: number } {
  const rows: Keyword[] = [];
  const seen = new Set<string>();
  let skipped = 0;
  for (const item of items) {
    const keyword = clean(item.name?.replace(/^#\s*/, ""));
    const id = String(item.id ?? "").trim();
    if (!id || !keyword || seen.has(id)) {
      skipped++;
      continue;
    }
    seen.add(id);
    rows.push({
      id,
      keyword,
      category: clean(item.level1),
      subcategory: clean(item.level2),
      leaf: clean(item.level3),
      source: clean(item.source),
      tags: [...new Set((item.tags ?? []).map((tag) => clean(tag)).filter((tag): tag is string => !!tag))],
      search_volume: parseWhole(item.searchVolume),
      active_products: parseWhole(item.activeProducts),
      rank: 0,
      images: (item.images ?? []).filter((url) => /^https:\/\//.test(url)).slice(0, MAX_IMAGES),
    });
  }
  rows.sort((a, b) => b.search_volume - a.search_volume);
  rows.forEach((row, index) => { row.rank = index + 1; });
  return { rows, skipped };
}

/** Searches per product on offer: the higher, the more people look for something few sellers have. */
export function demandPerProduct(keyword: Pick<Keyword, "search_volume" | "active_products">): number {
  return keyword.search_volume / Math.max(1, keyword.active_products);
}

export const KEYWORD_SORTS = [
  { key: "search", label: "Paling banyak dicari" },
  { key: "demand", label: "Peluang terbaik" },
  { key: "competition", label: "Persaingan terendah" },
] as const;
export type KeywordSort = (typeof KEYWORD_SORTS)[number]["key"];

export function sortKeywords(rows: Keyword[], sort: KeywordSort): Keyword[] {
  const copy = [...rows];
  if (sort === "demand") return copy.sort((a, b) => demandPerProduct(b) - demandPerProduct(a) || a.rank - b.rank);
  if (sort === "competition") return copy.sort((a, b) => a.active_products - b.active_products || a.rank - b.rank);
  return copy.sort((a, b) => a.rank - b.rank);
}

/** Where a shopper would look for the keyword: TikTok Shop, with the words already typed in its search box. */
export const keywordSearchUrl = (keyword: string) => tiktokShopSearchUrl(keyword);
