/**
 * Which search terms the daily Riset Produk scrape uses. A different one each day, so the catalogue grows
 * instead of fetching the same products again.
 */

/** Broad affiliate topics across categories. Popular ones first: the free Apify credit may not reach the end. */
export const ROTATION_KEYWORDS = [
  "celana pria", "gamis wanita", "rak organizer", "botol minum", "sepatu sneakers", "lip cream",
  "lampu tidur", "earphone bluetooth", "hijab pashmina", "blender portable", "mainan edukasi anak", "skincare pria",
  "tumbler", "sprei", "daster", "sandal wanita", "case hp", "perlengkapan bayi",
  "alat masak", "dompet wanita", "parfum", "jaket hoodie", "kipas portable", "sabun cuci muka",
  "mukena", "kaos kaki", "powerbank", "pembersih rumah", "camilan", "alat olahraga",
  "aksesoris motor", "tas sekolah", "kue kering lebaran", "vitamin", "jam tangan", "dekorasi kamar",
];

/** Rotation start: the run of 8 December 2026, 03.00 WIB, takes the first slot. */
export const ROTATION_START_DAY = Date.UTC(2026, 11, 7) / 86_400_000;

/** The rotation with one of the admins' niches after every six broad topics (about once a week). */
export function dailyPool(niches: string[], base: string[] = ROTATION_KEYWORDS): string[] {
  const mine = [...new Set(niches)];
  if (mine.length === 0) return base;
  const pool: string[] = [];
  let used = 0;
  base.forEach((keyword, i) => {
    pool.push(keyword);
    if (i % 6 === 5) pool.push(mine[used++ % mine.length]);
  });
  // More niches than slots: the rest still get a turn at the end of the cycle.
  return [...pool, ...mine.slice(used)];
}

/** `count` keywords for run number `run` (0, 1, 2, ...), starting `shift` places into the pool. */
export function pickKeywords(pool: string[], count: number, run: number, shift = 0): string[] {
  if (pool.length === 0 || count <= 0) return [];
  const n = Math.min(count, pool.length);
  const start = (((run * n + shift) % pool.length) + pool.length) % pool.length;
  return [...new Set(Array.from({ length: n }, (_, i) => pool[(start + i) % pool.length]))];
}
