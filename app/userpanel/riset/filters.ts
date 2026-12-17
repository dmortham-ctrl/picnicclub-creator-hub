export const SORTS = [
  ["rank", "Peringkat"],
  ["commission", "Komisi tertinggi"],
  ["sold", "Terjual terbanyak"],
  ["price", "Harga terendah"],
] as const;
export type SortKey = (typeof SORTS)[number][0];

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
