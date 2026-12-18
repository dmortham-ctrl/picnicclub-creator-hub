/**
 * Riset Produk, "Semua Kategori" (TikTok Shop): products of the categories that the Partner Center's ranking pages do
 * not offer, read from its Product Marketplace by scripts/tiktok-market-collect.js. The Marketplace has no ranking:
 * what it shows is total sold since listing, so products are ordered by that and labelled as such.
 */

import { isJunkListing } from "@/lib/research";
import { parseRupiah } from "@/lib/riset-mcn";

/** Products kept per category. */
export const MARKET_TOP = 100;

/**
 * The Marketplace's categories the ranking pages do not have, in its English wording, with our name for each.
 * "Virtual Products" and "Bookings and coupons" are not goods a creator can show, so they are left out.
 */
export const MARKET_CATEGORIES: Record<string, string> = {
  "Textiles & Soft Furnishings": "Tekstil & Furnitur Lunak",
  "Household Appliances": "Peralatan Rumah Tangga",
  Shoes: "Sepatu",
  "Computers & Office Equipment": "Komputer & Peralatan Kantor",
  "Pet Supplies": "Perlengkapan Hewan Peliharaan",
  "Sports & Outdoor": "Olahraga & Outdoor",
  "Toys & Hobbies": "Mainan & Hobi",
  Furniture: "Furnitur",
  "Tools & Hardware": "Perkakas & Hardware",
  "Home Improvement": "Renovasi Rumah",
  "Automotive & Motorcycle": "Otomotif & Motor",
  "Fashion Accessories": "Aksesori Fashion",
  Health: "Kesehatan",
  "Books, Magazines & Audio": "Buku, Majalah & Audio",
  "Kids' Fashion": "Fashion Anak",
  "Pre-Owned": "Barang Bekas",
  Collectibles: "Koleksi",
  "Jewelry Accessories & Derivatives": "Perhiasan & Turunannya",
};

/** One product card of the Marketplace, as the collector reads it. */
export type MarketItem = {
  id: string;
  title: string;
  image: string | null;
  floor: string | null; // "Rp768.000"
  ceil: string | null; // "Rp2.707.000"
  sold: string | null; // "1.876 sold", "25,0RB sold"
  rate: string | null; // hundredths of a percent: "1000" = 10%
  earn: string | null; // "Earn Rp76.800"
  shop: string | null;
  rating: number | null;
  category: string; // the Marketplace's English name
};

export type MarketRow = {
  id: string;
  title: string;
  category: string;
  image_url: string | null;
  shop_name: string | null;
  price_idr: number | null;
  price_max_idr: number | null;
  sold_total: number;
  rating: number | null;
  commission_percent: number | null;
  earn_idr: number | null;
  rank: number;
};

/**
 * "1.876 sold" -> 1876, "25,0RB sold" -> 25000, "1,2JT sold" -> 1200000. Indonesian figures use "." for thousands and
 * "," for decimals; a K or M suffix is English style.
 */
export function parseSold(text: string | null): number | null {
  const match = text?.trim().match(/^([\d.,]+)\s*(RB|JT|K|M)?\+?(?:\s+sold)?$/i);
  if (!match) return null;
  const unit = match[2]?.toUpperCase();
  const raw = match[1];
  const normal = unit === "RB" || unit === "JT" ? raw.replace(/\./g, "").replace(",", ".") : unit ? raw.replace(/,/g, "") : raw.replace(/[.,]/g, "");
  const value = Number(normal);
  if (!Number.isFinite(value)) return null;
  const times = unit === "JT" || unit === "M" ? 1_000_000 : unit === "RB" || unit === "K" ? 1_000 : 1;
  return Math.round(value * times);
}

/** The signed query on the dashboard's image links expires; the file itself is public without it. */
const imageUrl = (url: string | null) => (url?.startsWith("https://") ? url.split("?")[0] : null);

/** One row per product, ranked by total sold within its category, the best MARKET_TOP of each kept. */
export function parseMarket(items: MarketItem[]): { rows: MarketRow[]; skipped: number } {
  const byId = new Map<string, MarketRow>();
  let skipped = 0;
  for (const item of items) {
    const category = MARKET_CATEGORIES[item?.category ?? ""];
    const title = item?.title?.trim();
    if (!category || !title || !/^\d{15,20}$/.test(item.id ?? "") || byId.has(item.id)) {
      skipped += 1;
      continue;
    }
    const low = parseRupiah(item.floor);
    const high = parseRupiah(item.ceil);
    if (isJunkListing(title, low !== null && low < 1000 ? null : low)) {
      skipped += 1;
      continue;
    }
    const rate = Number(item.rate);
    const earn = parseRupiah(item.earn);
    byId.set(item.id, {
      id: item.id,
      title,
      category,
      image_url: imageUrl(item.image),
      shop_name: item.shop?.trim() || null,
      price_idr: low,
      price_max_idr: high !== null && low !== null && high > low ? high : null,
      sold_total: parseSold(item.sold) ?? 0,
      rating: typeof item.rating === "number" && item.rating > 0 ? Math.round(item.rating * 10) / 10 : null,
      commission_percent: Number.isFinite(rate) && rate > 0 ? rate / 100 : null,
      earn_idr: earn,
      rank: 0,
    });
  }

  const rows: MarketRow[] = [];
  for (const category of new Set([...byId.values()].map((row) => row.category))) {
    const best = [...byId.values()].filter((row) => row.category === category).sort((a, b) => b.sold_total - a.sold_total);
    skipped += Math.max(0, best.length - MARKET_TOP);
    best.slice(0, MARKET_TOP).forEach((row, index) => rows.push({ ...row, rank: index + 1 }));
  }
  return { rows, skipped };
}

export type MarketSort = "sold" | "commission" | "price";
export const MARKET_SORTS: { key: MarketSort; label: string }[] = [
  { key: "sold", label: "Terjual terbanyak" },
  { key: "commission", label: "Komisi tertinggi" },
  { key: "price", label: "Harga terendah" },
];

export function sortMarket<T extends Pick<MarketRow, "sold_total" | "commission_percent" | "price_idr" | "rank">>(rows: T[], sort: MarketSort): T[] {
  const copy = [...rows];
  if (sort === "commission") return copy.sort((a, b) => (b.commission_percent ?? 0) - (a.commission_percent ?? 0) || a.rank - b.rank);
  if (sort === "price") return copy.sort((a, b) => (a.price_idr ?? Infinity) - (b.price_idr ?? Infinity) || a.rank - b.rank);
  return copy.sort((a, b) => b.sold_total - a.sold_total || a.rank - b.rank);
}
