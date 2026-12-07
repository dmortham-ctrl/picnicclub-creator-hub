/**
 * Riset Produk: turns Apify scraper output into rows for public.research_products and
 * decides the filter flags (Baru Meledak, Siap Affiliate, Musim Berikutnya, Waspada).
 * "Pesaing Sepi" is computed in SQL (research_refresh_competition) because it needs the
 * whole catalogue.
 *
 * Every rule here is version 1 and deliberately simple, see docs/PRD-riset-produk.md §6.
 * All sales numbers are estimates and are labelled that way in the UI.
 */

import { CATEGORY_TOPS, categorize, subsOf } from "@/lib/categories";

export type Platform = "shopee" | "tiktok";

export type Campaign = {
  key: string;
  name: string;
  starts_on: string; // YYYY-MM-DD
  peak_on: string;
  ends_on: string;
  keywords: string[];
};

/** A row ready to upsert into research_products (competition columns are filled by SQL). */
export type ResearchRow = {
  platform: Platform;
  external_id: string;
  title: string;
  category: string | null;
  image_url: string | null;
  product_url: string | null;
  shop_id: string | null;
  shop_name: string | null;
  location: string | null;
  price_idr: number | null;
  original_price_idr: number | null;
  rating: number | null;
  review_count: number | null;
  period: string | null;
  sold_period: number | null;
  sold_month_est: number | null;
  revenue_month_est_idr: number | null;
  growth_percent: number | null;
  commission_percent: number | null;
  launch_date: string | null;
  breakout_score: number;
  is_breakout: boolean;
  is_sweet_spot: boolean;
  seasonal_tag: string | null;
  is_risky: boolean;
  risk_reason: string | null;
  source: string;
  raw: Record<string, unknown>;
  last_scraped_at: string;
};

export type ImportContext = {
  usdToIdr: number;
  campaigns: Campaign[];
  now?: Date;
};

export const BREAKOUT_MIN_SCORE = 60;
export const SWEET_SPOT = { minPrice: 30_000, maxPrice: 150_000, minRating: 4.7, minMonthlySold: 10, minTotalSold: 20 };

const num = (value: unknown): number | null => {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
};
const str = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value.trim() : null);
const idStr = (value: unknown): string | null => (typeof value === "number" && Number.isFinite(value) ? String(value) : str(value));
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const rounded = (n: number | null) => (n === null ? null : Math.round(n));

/** Scale a sales figure from its scraping window to a 30-day month. */
export function toMonthly(value: number | null, period: string | null): number | null {
  if (value === null) return null;
  if (period === "last7Day") return (value * 30) / 7;
  if (period === "lastDay") return value * 30;
  return value; // last30Day, a past calendar month, or unknown
}

/** 0-100. Growth counts most, then how new the product is, then real volume. */
export function breakoutScore(input: { growth: number | null; launchDate: string | null; monthlySold: number | null; now: Date }): number {
  const growthPart = input.growth === null ? 0 : (clamp(input.growth, 0, 300) / 300) * 55;
  let newPart = 0;
  if (input.launchDate) {
    const days = (input.now.getTime() - new Date(input.launchDate).getTime()) / 86_400_000;
    if (days >= 0) newPart = days <= 60 ? 25 : days <= 180 ? 15 : days <= 365 ? 6 : 0;
  }
  const volumePart = input.monthlySold === null ? 0 : (clamp(input.monthlySold, 0, 300) / 300) * 20;
  return Math.round(growthPart + newPart + volumePart);
}

/** "Siap Affiliate": comfortable price for impulse buys, good rating, proven sales. */
export function isSweetSpot(input: { priceIdr: number | null; rating: number | null; monthlySold: number | null; soldTotal?: number | null }): boolean {
  const { priceIdr, rating, monthlySold, soldTotal = null } = input;
  if (priceIdr === null || (monthlySold === null && soldTotal === null)) return false;
  if (priceIdr < SWEET_SPOT.minPrice || priceIdr > SWEET_SPOT.maxPrice) return false;
  if (rating !== null && rating < SWEET_SPOT.minRating) return false;
  // Some sources only give a lifetime total: fall back to a total-sold threshold until monthly history exists.
  return monthlySold !== null ? monthlySold >= SWEET_SPOT.minMonthlySold : (soldTotal ?? 0) >= SWEET_SPOT.minTotalSold;
}

/** "Waspada": numbers that do not add up. Returns a short reason, or null when nothing is odd. */
export function riskReason(input: { units: number | null; revenue: number | null; avgPrice: number | null; rating: number | null; monthlySold: number | null }): string | null {
  const { units, revenue, avgPrice, rating, monthlySold } = input;
  if (units === 0 && revenue !== null && revenue > 0) return "Ada omzet tapi terjual 0";
  if (units && revenue !== null && avgPrice && Math.abs(revenue / units - avgPrice) / avgPrice > 0.5) return "Omzet tidak sesuai harga rata-rata";
  if (rating !== null && rating > 0 && rating < 4 && (monthlySold ?? 0) >= 1000) return "Rating rendah tapi terjual besar";
  if (rating !== null && rating > 0 && rating < 3.8) return "Rating rendah";
  return null;
}

/** First campaign whose keywords appear in the product's title or category. */
export function seasonalTag(title: string, category: string | null, campaigns: Campaign[]): string | null {
  const haystack = `${title} ${category ?? ""}`.toLowerCase();
  for (const campaign of campaigns) {
    if (campaign.keywords.some((keyword) => haystack.includes(keyword.toLowerCase()))) return campaign.key;
  }
  return null;
}

/** "Ramai dicari" = steady high monthly sales, "Sedang naik" = sales growing. Null when neither. */
export function trendBadge(input: { growth_percent: number | null; sold_month_est: number | null }): "Ramai dicari" | "Sedang naik" | null {
  if (input.growth_percent !== null && input.growth_percent >= 50) return "Sedang naik";
  if (input.sold_month_est !== null && input.sold_month_est >= 300) return "Ramai dicari";
  return null;
}

/** First level of a category path such as "Fashion › Jas Hujan"; "Lainnya" when unknown. */
export function topCategory(category: string | null): string {
  const first = category?.split("›")[0]?.trim();
  return first || "Lainnya";
}

/** Days until a date (negative = past), counted in whole days. */
export function daysUntil(date: string, now: Date): number {
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((new Date(`${date}T00:00:00Z`).getTime() - day(now)) / 86_400_000);
}

/** A campaign counts as "musim berikutnya" while it runs, or when it starts within `horizon` days. */
export function campaignIsNear(campaign: Campaign, now: Date, horizon = 60): boolean {
  return daysUntil(campaign.ends_on, now) >= 0 && daysUntil(campaign.starts_on, now) <= horizon;
}

/**
 * Listings that are not real products: "do not buy" placeholders, free-gift add-ons with a minimum spend,
 * and sentinel prices (999999, under Rp1.000). Dropped on import so they never reach the rankings.
 */
export function isJunkListing(title: string, priceIdr: number | null): boolean {
  if (/do\s*n[o']?t\s*buy|jangan\s*(di)?beli|not\s*for\s*sale|tidak\s*dijual/i.test(title)) return true;
  if (/^\W*(free|gratis)\s*gift\b/i.test(title) || /\bmin(imal)?\.?\s*belanja\b/i.test(title)) return true;
  return priceIdr !== null && (priceIdr < 1000 || /^9{6,}$/.test(String(Math.round(priceIdr))));
}

type RawRow = Record<string, unknown>;

type Scored = "breakout_score" | "is_breakout" | "is_sweet_spot" | "seasonal_tag" | "is_risky" | "risk_reason";
type Unscored = Omit<ResearchRow, Scored> & { _units: number | null; _revenue: number | null; _avg: number | null };

/** Recomputes every derived flag of a row from its raw numbers. Also used after sales deltas are filled in. */
export function rescore(row: Omit<ResearchRow, Scored>, extra: { units: number | null; revenue: number | null; avg: number | null }, ctx: ImportContext): ResearchRow {
  const now = ctx.now ?? new Date();
  const score = breakoutScore({ growth: row.growth_percent, launchDate: row.launch_date, monthlySold: row.sold_month_est, now });
  const reason = riskReason({ units: extra.units, revenue: extra.revenue, avgPrice: extra.avg, rating: row.rating, monthlySold: row.sold_month_est });
  return {
    ...row,
    breakout_score: score,
    is_breakout: score >= BREAKOUT_MIN_SCORE,
    is_sweet_spot: isSweetSpot({ priceIdr: row.price_idr, rating: row.rating, monthlySold: row.sold_month_est, soldTotal: row.sold_month_est === null ? row.sold_period : null }),
    seasonal_tag: seasonalTag(row.title, row.category, ctx.campaigns),
    is_risky: reason !== null,
    risk_reason: reason,
  };
}

function finish(base: Unscored, ctx: ImportContext): ResearchRow {
  const { _units, _revenue, _avg, ...row } = base;
  const scored = rescore(row, { units: _units, revenue: _revenue, avg: _avg }, ctx);
  // Our own category tree ("Fashion Wanita › Celana") replaces the source's one-level, often wrong, category.
  return { ...scored, category: categorize(row.title, row.category) };
}

export const TIKTOK_SEARCH_SOURCE = "herus13/tiktok-shop-scraper";
export const TIKTOK_DETAIL_SOURCE = "devcake/tiktok-shop-data-scraper";

/** The old TikTok keyword search shows exact totals only for small sellers; from 50 up they are steps (50, 100, 250, 1000...). */
export const ROUNDED_TOTAL_FROM = 50;
export const isRoundedTotal = (source: string | null | undefined, total: number | null) => source === TIKTOK_SEARCH_SOURCE && (total ?? 0) >= ROUNDED_TOTAL_FROM;

/** The 19-digit TikTok Shop product id at the end of a product link, so every TikTok source uses the same key. */
export const tiktokIdFromUrl = (url: string | null): string | null => url?.match(/(?:^|\D)(1\d{18})\/?(?:\?.*)?$/)?.[1] ?? null;

/**
 * Signed TikTok Shop image links stop working about a day after the scrape. The same file is served unsigned by
 * ByteDance's public image host, so store that address instead (and ask for a 400px thumbnail).
 */
export function stableImageUrl(url: string | null): string | null {
  const match = url?.match(/^https:\/\/[a-z0-9-]+\.tokopedia-static\.net(\/tos-[^?]+)/i);
  return match ? `https://p16-oec-sg.ibyteimg.com${match[1].replace(/:200:200\./, ":400:400.")}` : url;
}

export type PriorSales = { sold_period: number | null; sold_month_est: number | null; last_scraped_at: string; source?: string | null };

/**
 * Sources that only report a lifetime total (TikTok keyword search) get a monthly rate from two scrapes apart:
 * (total now - total before) / days between * 30. Growth compares that rate with the previous one.
 * Needs at least ~20 hours between scrapes, otherwise the row keeps what it had. Rounded totals, unchanged totals and
 * totals from two different scrapers give no estimate: those differences are not sales figures.
 */
export function withSalesDelta(row: ResearchRow, prior: PriorSales | undefined, ctx: ImportContext): ResearchRow {
  const now = ctx.now ?? new Date();
  if (!prior || prior.sold_period === null || row.sold_period === null) return row;
  if (prior.source && prior.source !== row.source) return row;
  if (isRoundedTotal(row.source, row.sold_period) || isRoundedTotal(row.source, prior.sold_period)) return row;
  const days = (now.getTime() - new Date(prior.last_scraped_at).getTime()) / 86_400_000;
  const delta = row.sold_period - prior.sold_period;
  if (days < 0.8 || delta <= 0) {
    // Too soon, nothing sold, or the listing counter reset: keep the previous estimate instead of inventing one.
    if (prior.sold_month_est === null) return row;
    const monthly = prior.sold_month_est;
    return rescore({ ...row, sold_month_est: monthly, revenue_month_est_idr: row.price_idr === null ? null : Math.round(monthly * row.price_idr) }, { units: row.sold_period, revenue: null, avg: null }, ctx);
  }
  const monthly = Math.round((delta / days) * 30);
  const before = prior.sold_month_est;
  const growth = before !== null && before >= 3 ? Math.round(((monthly - before) / before) * 100) : null;
  return rescore(
    { ...row, sold_month_est: monthly, revenue_month_est_idr: row.price_idr === null ? null : Math.round(monthly * row.price_idr), growth_percent: growth },
    { units: row.sold_period, revenue: null, avg: null },
    ctx,
  );
}

/** lergassy/tiktok-shop-top-products-scraper (USD revenue, sales for a window). */
export function fromTikTok(row: RawRow, ctx: ImportContext): ResearchRow | null {
  const id = str(row.productId);
  const title = str(row.title);
  if (!id || !title) return null;
  const period = str(row.period);
  const usd = ctx.usdToIdr;
  const units = num(row.unitsSold);
  const revenueUsd = num(row.revenue);
  const avgUsd = num(row.avgSellingPrice) ?? num(row.minPrice);
  const names = row.categoryNames;
  const category = Array.isArray(names) ? names.filter((n) => typeof n === "string").join(" › ") || null : str(names);
  const nowIso = (ctx.now ?? new Date()).toISOString();
  return finish(
    {
      platform: "tiktok",
      external_id: id,
      title,
      category,
      image_url: str(row.imageUrl),
      product_url: str(row.url),
      shop_id: str(row.shopId),
      shop_name: str(row.shopName),
      location: null,
      price_idr: rounded(avgUsd === null ? null : avgUsd * usd),
      original_price_idr: null,
      rating: num(row.rating),
      review_count: null,
      period,
      sold_period: rounded(units),
      sold_month_est: rounded(toMonthly(units, period)),
      revenue_month_est_idr: rounded(toMonthly(revenueUsd === null ? null : revenueUsd * usd, period)),
      growth_percent: num(row.revenueGrowthPercent),
      commission_percent: num(row.commissionRatePercent),
      launch_date: str(row.launchDate)?.slice(0, 10) ?? null,
      source: "lergassy/tiktok-shop-top-products-scraper",
      raw: row,
      last_scraped_at: nowIso,
      _units: units,
      _revenue: revenueUsd,
      _avg: avgUsd,
    },
    ctx,
  );
}

/** "50k+" -> 50000, "1m+" -> 1000000, "500+" -> 500. "<100" and anything unreadable -> null (no usable lower bound). */
export function parseSoldBracket(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const match = value.trim().toLowerCase().match(/^(\d+(?:[.,]\d+)?)\s*([kmb])?\+?$/);
  if (!match) return null;
  const base = Number(match[1].replace(",", "."));
  const factor = match[2] === "k" ? 1e3 : match[2] === "m" ? 1e6 : match[2] === "b" ? 1e9 : 1;
  return Math.round(base * factor);
}

/**
 * Shopee scrapers (IDR prices). Shopee hides exact units sold from logged-out visitors:
 * lergassy/shopee-scraper gives no sales; gio21/shopee-scraper gives a lower-bound bracket ("50k+").
 */
export function fromShopee(row: RawRow, ctx: ImportContext): ResearchRow | null {
  const id = idStr(row.itemId);
  const title = str(row.title) ?? str(row.name);
  if (!id || !title) return null;
  const currency = str(row.currency);
  if (currency && currency !== "IDR") return null;
  const price = num(row.price);
  const original = num(row.originalPrice);
  const sold = num(row.sold) ?? num(row.historicalSold) ?? num(row.unitsSold) ?? parseSoldBracket(row.historicalSoldEstimated);
  const images = Array.isArray(row.images) ? row.images.filter((url): url is string => typeof url === "string") : [];
  const { images: _images, ...rawRow } = row;
  void _images;
  const nowIso = (ctx.now ?? new Date()).toISOString();
  return finish(
    {
      platform: "shopee",
      external_id: id,
      title,
      category: str(row.category),
      image_url: str(row.imageUrl) ?? images[0] ?? null,
      product_url: str(row.url),
      shop_id: idStr(row.shopId),
      shop_name: str(row.shopName),
      location: str(row.location),
      price_idr: rounded(price),
      original_price_idr: rounded(original),
      rating: num(row.rating),
      review_count: rounded(num(row.reviewCount) ?? num(row.ratingCount)),
      period: sold === null ? null : "total",
      sold_period: rounded(sold),
      sold_month_est: null, // a lifetime total (or its lower bound), not a monthly figure: no monthly estimate without history
      revenue_month_est_idr: null,
      growth_percent: null,
      commission_percent: null,
      launch_date: null,
      source: "historicalSoldEstimated" in row || "name" in row ? "gio21/shopee-scraper" : "lergassy/shopee-scraper",
      raw: rawRow,
      last_scraped_at: nowIso,
      _units: sold,
      _revenue: null,
      _avg: null,
    },
    ctx,
  );
}

/** herus13/tiktok-shop-scraper: keyword search results (IDR prices on the ID storefront, lifetime units sold). */
export function fromTikTokSearch(row: RawRow, ctx: ImportContext): ResearchRow | null {
  const id = tiktokIdFromUrl(str(row.product_url)) ?? str(row.product_id);
  const title = str(row.title);
  if (!id || !title) return null;
  const currency = str(row.currency);
  if (currency && currency !== "IDR") return null;
  const status = str(row["_meta.status"]) ?? str((row._meta as RawRow | undefined)?.status);
  if (status && status !== "ok") return null;
  const path = Array.isArray(row.category_path) ? (row.category_path as RawRow[]).map((node) => str(node?.name)).filter((name): name is string => name !== null) : [];
  const sold = num(row.sold_count);
  const { image_urls: _images, ...rawRow } = row;
  void _images;
  return finish(
    {
      platform: "tiktok",
      external_id: id,
      title,
      category: path.length ? path.join(" › ") : null,
      image_url: stableImageUrl(str(row.main_image)),
      product_url: str(row.product_url),
      shop_id: str(row.seller_id),
      shop_name: str(row.seller_name),
      location: null,
      price_idr: rounded(num(row.price)),
      original_price_idr: rounded(num(row.original_price)),
      rating: num(row.rating),
      review_count: rounded(num(row.review_count)),
      period: "total",
      sold_period: rounded(sold),
      sold_month_est: null, // a lifetime total, not a monthly figure: monthly needs two scrapes apart
      revenue_month_est_idr: null,
      growth_percent: null,
      commission_percent: null,
      launch_date: null,
      source: TIKTOK_SEARCH_SOURCE,
      raw: rawRow,
      last_scraped_at: (ctx.now ?? new Date()).toISOString(),
      _units: sold,
      _revenue: null,
      _avg: null,
    },
    ctx,
  );
}

/**
 * Some results come from the search card only and carry a promo teaser ("Rp900", normally Rp99.000). Such a price
 * is not what a buyer pays, so it is left empty instead of ranking the product on it.
 */
const isTeaserPrice = (price: number, original: number | null) => original !== null && price < 10_000 && price < original * 0.2;

/** devcake/tiktok-shop-data-scraper: keyword search plus product page, IDR prices, exact lifetime units sold. */
export function fromTikTokDetail(row: RawRow, ctx: ImportContext): ResearchRow | null {
  const id = idStr(row.product_id);
  const title = str(row.title);
  if (!id || !title) return null;
  const currency = str(row.currency);
  if (currency && currency !== "IDR") return null;
  const seller = (row.seller ?? {}) as RawRow;
  const path = (Array.isArray(row.categories) ? (row.categories as RawRow[]) : [])
    .slice()
    .sort((a, b) => (num(a?.level) ?? 0) - (num(b?.level) ?? 0))
    .map((node) => str(node?.category_name))
    .filter((name): name is string => name !== null);
  const original = num(row.original_price);
  const listed = num(row.price);
  const price = listed !== null && isTeaserPrice(listed, original) ? null : listed;
  const sold = num(row.sold_count);
  // Long texts and variant lists are not used anywhere and would bloat the table.
  const rawRow = Object.fromEntries(Object.entries(row).filter(([key]) => !["variants", "variant_defaults", "promotions", "description", "description_images", "videos", "specifications", "shipping"].includes(key)));
  const product = finish(
    {
      platform: "tiktok",
      external_id: id,
      title,
      category: path.length ? path.join(" › ") : null,
      image_url: stableImageUrl(str(row.image_url)),
      product_url: str(row.url),
      shop_id: idStr(seller.seller_id),
      shop_name: str(seller.name),
      location: null,
      price_idr: rounded(price),
      original_price_idr: rounded(original),
      rating: num(row.rating),
      review_count: rounded(num(row.review_count)),
      period: "total",
      sold_period: rounded(sold),
      sold_month_est: null, // a lifetime total, not a monthly figure: monthly needs two scrapes apart
      revenue_month_est_idr: null,
      growth_percent: null,
      commission_percent: null,
      launch_date: null,
      source: TIKTOK_DETAIL_SOURCE,
      raw: rawRow,
      last_scraped_at: (ctx.now ?? new Date()).toISOString(),
      _units: sold,
      _revenue: null,
      _avg: null,
    },
    ctx,
  );
  // TikTok's own category tree is the one we copied, so when both levels match it beats guessing from the title.
  const [top, sub] = path;
  return top && sub && CATEGORY_TOPS.includes(top) && subsOf(top).includes(sub) ? { ...product, category: `${top} › ${sub}` } : product;
}

export type ParsedImport = { rows: ResearchRow[]; platform: Platform | null; total: number; skipped: number; error?: string };

/** Accepts the JSON array downloaded from an Apify dataset (or an object holding an `items` array). */
export function parseImport(text: string, ctx: ImportContext): ParsedImport {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { rows: [], platform: null, total: 0, skipped: 0, error: "Teks bukan JSON yang valid. Salin isi dataset dari Apify (format JSON)." };
  }
  const list = Array.isArray(data) ? data : Array.isArray((data as { items?: unknown })?.items) ? (data as { items: unknown[] }).items : null;
  if (!list) return { rows: [], platform: null, total: 0, skipped: 0, error: "JSON harus berupa daftar produk (array)." };

  const rows: ResearchRow[] = [];
  const seen = new Set<string>();
  let platform: Platform | null = null;
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const raw = item as RawRow;
    const isTikTok = "productId" in raw && ("unitsSold" in raw || "revenue" in raw);
    const isTikTokSearch = "product_id" in raw && "sold_count" in raw;
    const isTikTokDetail = isTikTokSearch && "seller" in raw;
    const row = isTikTok ? fromTikTok(raw, ctx) : isTikTokDetail ? fromTikTokDetail(raw, ctx) : isTikTokSearch ? fromTikTokSearch(raw, ctx) : "itemId" in raw ? fromShopee(raw, ctx) : null;
    if (!row || isJunkListing(row.title, row.price_idr)) continue;
    const key = `${row.platform}:${row.external_id}`;
    if (seen.has(key)) continue; // an upsert cannot touch the same row twice in one batch
    seen.add(key);
    platform = platform ?? row.platform;
    rows.push(row);
  }
  const error = rows.length === 0 ? "Tidak ada produk yang dikenali. Pakai hasil dari scraper TikTok Shop (Top Products atau pencarian kata kunci) atau Shopee Scraper." : undefined;
  return { rows, platform, total: list.length, skipped: list.length - rows.length, error };
}
