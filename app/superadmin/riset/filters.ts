import type { Product } from "./research-context";
import { salesOf } from "./format";

export type ChipKey = "breakout" | "sweet" | "sepi" | "musim" | "waspada";

export const CHIPS: { key: ChipKey; label: string; hint: string }[] = [
  { key: "breakout", label: "🚀 Baru Meledak", hint: "Skor meledak 60 ke atas: pertumbuhan cepat, produk baru, volume nyata" },
  { key: "sweet", label: "🎯 Siap Affiliate", hint: "Harga Rp30–150 rb, rating 4,7 ke atas, terjual minimal 10 per bulan" },
  { key: "sepi", label: "💎 Pesaing Sepi", hint: "Maksimal 3 penjual dengan produk serupa di katalog kita (estimasi kasar)" },
  { key: "musim", label: "📅 Musim Berikutnya", hint: "Cocok dengan kampanye yang sedang berjalan atau mulai dalam 60 hari" },
  { key: "waspada", label: "🛡️ Sembunyikan Waspada", hint: "Sembunyikan produk yang angkanya tidak masuk akal" },
];

export const SORTS = [
  ["revenue", "Omzet terbesar"],
  ["sold", "Terjual terbanyak"],
  ["commission", "Komisi tertinggi"],
  ["score", "Skor potensi"],
  ["growth", "Pertumbuhan"],
  ["price", "Harga termurah"],
  ["recent", "Terbaru diambil"],
] as const;
export type SortKey = (typeof SORTS)[number][0];

export function matchesChip(product: Product, key: ChipKey, nearKeys: Set<string>): boolean {
  if (key === "breakout") return product.is_breakout;
  if (key === "sweet") return product.is_sweet_spot;
  if (key === "sepi") return product.is_low_competition;
  if (key === "musim") return product.seasonal_tag !== null && nearKeys.has(product.seasonal_tag);
  return !product.is_risky;
}

export function sortProducts(list: Product[], sort: SortKey): Product[] {
  const value = (p: Product): number => {
    if (sort === "revenue") return salesOf(p).revenue ?? -1;
    if (sort === "sold") return salesOf(p).sold ?? -1;
    if (sort === "commission") return p.commission_percent ?? -1;
    if (sort === "score") return p.breakout_score;
    if (sort === "growth") return p.growth_percent ?? -1e9;
    if (sort === "price") return p.price_idr === null ? -Infinity : -p.price_idr;
    return new Date(p.last_scraped_at).getTime();
  };
  return [...list].sort((a, b) => value(b) - value(a));
}

/** Page numbers with gaps: 1 … 4 5 [6] 7 8 … 20 */
export function pageWindow(current: number, total: number): (number | "gap")[] {
  const pages = new Set<number>([0, total - 1]);
  for (let i = current - 2; i <= current + 2; i++) if (i >= 0 && i < total) pages.add(i);
  const sorted = [...pages].sort((a, b) => a - b);
  const result: (number | "gap")[] = [];
  sorted.forEach((page, i) => {
    if (i > 0 && page - sorted[i - 1] > 1) result.push("gap");
    result.push(page);
  });
  return result;
}
