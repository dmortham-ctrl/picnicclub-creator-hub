import type { Product } from "./research-context";
import { salesOf } from "./format";

export const SORTS = [
  ["rank", "Peringkat"],
  ["commission", "Komisi tertinggi"],
  ["sold", "Terjual terbanyak"],
  ["price", "Harga terendah"],
] as const;
export type SortKey = (typeof SORTS)[number][0];

/** Every order except "rank", which depends on the tab and category on screen. */
export function sortProducts(list: Product[], sort: Exclude<SortKey, "rank"> | "revenue"): Product[] {
  const value = (p: Product): number => {
    if (sort === "revenue") return salesOf(p).revenue ?? -1;
    if (sort === "sold") return salesOf(p).sold ?? -1;
    if (sort === "commission") return p.commission_percent ?? -1;
    return p.price_idr === null ? -Infinity : -p.price_idr;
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
