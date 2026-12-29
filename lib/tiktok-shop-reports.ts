// Which TikTok Shop Analytics reports the superadmin test page shows, their request parameters and columns.
// Safe to import from the browser.
import { z } from "zod";

export const REPORTS = ["shop", "videos", "lives", "products", "best_products", "best_creators", "best_videos", "best_lives", "keyword_options", "keywords"] as const;
export type Report = (typeof REPORTS)[number];

export const ACCOUNT_TYPES = [
  ["ALL", "Semua akun"],
  ["AFFILIATE_ACCOUNTS", "Akun affiliate"],
  ["OFFICIAL_ACCOUNTS", "Akun resmi toko"],
  ["MARKETING_ACCOUNTS", "Akun marketing"],
] as const;

export const RANKING_TYPES = [
  ["TOP_SEARCH", "Paling dicari", "TOP_SEARCH_KEYWORDS"],
  ["RISING", "Sedang naik", "RISING_KEYWORDS"],
  ["HIGH_POTENTIAL", "Berpotensi", "HIGH_POTENTIAL_KEYWORDS"],
] as const;

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const reportQuery = z.object({
  report: z.enum(REPORTS),
  days: z.enum(["7", "28", "30"]).default("7"),
  slot: z.enum(["1D", "7D", "30D"]).default("7D"),
  account: z.enum(["ALL", "AFFILIATE_ACCOUNTS", "OFFICIAL_ACCOUNTS", "MARKETING_ACCOUNTS"]).default("ALL"),
  ranking: z.enum(["TOP_SEARCH", "RISING", "HIGH_POTENTIAL"]).default("TOP_SEARCH"),
  intent: z.enum(["PRODUCT", "CONTENT"]).default("PRODUCT"),
  granularity: z.enum(["DAY", "WEEK"]).default("WEEK"),
  category: z.string().regex(/^\d{1,20}$/).optional(),
  level: z.enum(["1", "2", "3"]).default("1"),
  latest: day.optional(),
  page: z.string().max(2000).optional(),
});
export type ReportQuery = z.infer<typeof reportQuery>;

// Shop dates are in the shop's time zone; our shop is in Indonesia.
export const jakartaDay = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now);

export function addDays(date: string, days: number) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

// The newest full Monday-to-Monday week whose Sunday is not after `latest`.
export function lastFullWeek(latest: string) {
  const weekday = new Date(`${latest}T00:00:00Z`).getUTCDay();
  const end = addDays(latest, 1 - (weekday === 0 ? 0 : weekday));
  return { start: addDays(end, -7), end };
}

export function buildRequest(query: ReportQuery, today: string): { path: string; params: Record<string, string> } {
  const range = { start_date_ge: addDays(today, -Number(query.days)), end_date_lt: today };
  const paged: Record<string, string> = query.page ? { page_token: query.page } : {};
  const ranked = { date: addDays(today, -1), time_slot: query.slot, currency: "LOCAL" };
  switch (query.report) {
    case "shop":
      return { path: "/analytics/202609/shop/performance", params: { ...range, granularity: "ALL", currency: "LOCAL" } };
    case "videos":
      return { path: "/analytics/202605/shop_videos/performance", params: { ...range, ...paged, page_size: "50", sort_field: "gmv", sort_order: "DESC", account_type: query.account } };
    case "lives":
      // This report has no "all accounts" option.
      return { path: "/analytics/202609/shop_lives/performance", params: { ...range, ...paged, page_size: "50", sort_field: "live_attributed_gmv", sort_order: "DESC", account_type: query.account === "ALL" ? "AFFILIATE_ACCOUNTS" : query.account } };
    case "products":
      return { path: "/analytics/202611/shop_products/performance", params: { ...range, ...paged, page_size: "50", sort_field: "GMV", sort_order: "DESC" } };
    case "best_products":
      return { path: "/analytics/202511/products/bestselling", params: ranked };
    case "best_creators":
      return { path: "/analytics/202511/creators/bestselling", params: { ...ranked, author_type: "AFFILIATE" } };
    case "best_videos":
      return { path: "/analytics/202511/videos/bestselling", params: ranked };
    case "best_lives":
      return { path: "/analytics/202511/lives/bestselling", params: ranked };
    case "keyword_options": {
      const moduleName = RANKING_TYPES.find(([value]) => value === query.ranking)![2];
      return { path: "/analytics/202611/search/options", params: { module: moduleName, page_size: "100" } };
    }
    case "keywords": {
      const latest = query.latest ?? addDays(today, -1);
      const granularity = query.ranking === "HIGH_POTENTIAL" ? "WEEK" : query.granularity;
      const dates = granularity === "WEEK" ? lastFullWeek(latest) : { start: latest, end: addDays(latest, 1) };
      return {
        path: "/analytics/202611/search/keyword_rankings",
        params: {
          ...paged,
          ranking_type: query.ranking,
          start_date: dates.start,
          end_date: dates.end,
          granularity,
          category_id: query.category ?? "",
          category_level: query.level,
          search_intent: query.intent,
          sort_order: "DESC",
          page_size: "100",
        },
      };
    }
  }
}

// Rankings refuse a date newer than their data and name the newest one in the message.
export function dateFromError(message: string, sent: string) {
  return (message.match(/\d{4}-\d{2}-\d{2}/g) ?? []).filter((date) => date < sent).sort().pop() ?? null;
}

export type Kind = "text" | "number" | "money" | "percent" | "image" | "time" | "names";
export type Column = { label: string; key: string; kind?: Kind };

export const LIST_KEYS: Partial<Record<Report, string>> = {
  videos: "videos",
  lives: "live_stream_sessions",
  products: "products",
  best_products: "products",
  best_creators: "creators",
  best_videos: "videos",
  best_lives: "lives",
  keywords: "keywords",
};

export const COLUMNS: Partial<Record<Report, Column[]>> = {
  videos: [
    { label: "Video", key: "title" },
    { label: "Kreator", key: "creator.user_name" },
    { label: "GMV", key: "gmv", kind: "money" },
    { label: "Terjual", key: "items_sold", kind: "number" },
    { label: "Pesanan", key: "sku_orders", kind: "number" },
    { label: "Tayangan", key: "views", kind: "number" },
    { label: "CTR", key: "click_through_rate", kind: "percent" },
    { label: "GPM", key: "gpm", kind: "money" },
    { label: "Diposting", key: "video_post_time" },
  ],
  lives: [
    { label: "LIVE", key: "title" },
    { label: "Kreator", key: "creator.user_name" },
    { label: "Mulai", key: "start_time", kind: "time" },
    { label: "GMV", key: "sales_performance.live_attributed_gmv", kind: "money" },
    { label: "Terjual", key: "sales_performance.live_attributed_items_sold", kind: "number" },
    { label: "Pesanan", key: "sales_performance.live_attributed_sku_orders", kind: "number" },
    { label: "Penonton", key: "traffic.viewers", kind: "number" },
    { label: "Puncak penonton", key: "traffic.pcu", kind: "number" },
    { label: "CTR", key: "traffic.ctr", kind: "percent" },
  ],
  products: [
    { label: "Foto", key: "product_info.image_url", kind: "image" },
    { label: "Produk", key: "product_info.title" },
    { label: "GMV", key: "total_performance.gmv", kind: "money" },
    { label: "Terjual", key: "total_performance.items_sold", kind: "number" },
    { label: "Pesanan", key: "total_performance.orders", kind: "number" },
    { label: "Klik", key: "total_performance.product_clicks", kind: "number" },
    { label: "CTR", key: "total_performance.ctr", kind: "percent" },
    { label: "GMV video affiliate", key: "affiliate_video_performance.attributed_video_gmv", kind: "money" },
    { label: "GMV LIVE affiliate", key: "affiliate_live_performance.live_attributed_gmv", kind: "money" },
  ],
  best_products: [
    { label: "#", key: "rank", kind: "number" },
    { label: "Foto", key: "product_image.thumb_urls.0", kind: "image" },
    { label: "Produk", key: "name" },
    { label: "Toko", key: "shop_name" },
    { label: "Kisaran GMV", key: "gmv_range" },
    { label: "Rating", key: "rating" },
  ],
  best_creators: [
    { label: "#", key: "rank", kind: "number" },
    { label: "Username", key: "user_name" },
    { label: "Nama", key: "nick_name" },
    { label: "Followers", key: "followers_count", kind: "number" },
    { label: "Likes", key: "likes_count", kind: "number" },
    { label: "Kisaran GMV", key: "gmv_range" },
  ],
  best_videos: [
    { label: "#", key: "rank", kind: "number" },
    { label: "Kreator", key: "nick_name" },
    { label: "Produk", key: "product_infos", kind: "names" },
    { label: "Kisaran GMV", key: "gmv_range" },
    { label: "Tayangan", key: "views", kind: "number" },
    { label: "Likes", key: "likes", kind: "number" },
    { label: "Diposting", key: "publish_time", kind: "time" },
  ],
  best_lives: [
    { label: "#", key: "rank", kind: "number" },
    { label: "LIVE", key: "title" },
    { label: "Kreator", key: "creator_nick_name" },
    { label: "Kisaran GMV", key: "gmv_range" },
    { label: "Mulai", key: "start_time", kind: "time" },
  ],
};

export const SHOP_TOTALS: Column[] = [
  { label: "GMV", key: "sales.gmv", kind: "money" },
  { label: "Pesanan", key: "sales.orders_count", kind: "number" },
  { label: "Produk terjual", key: "sales.items_sold", kind: "number" },
  { label: "Pembeli", key: "sales.customers_count", kind: "number" },
  { label: "Rata-rata per pesanan", key: "sales.avg_order_value", kind: "money" },
  { label: "Pengunjung per hari", key: "traffic.avg_visitors", kind: "number" },
  { label: "Klik produk", key: "traffic.product_clicks", kind: "number" },
  { label: "Konversi", key: "traffic.avg_conversation_rate", kind: "percent" },
  { label: "GMV video kreator", key: "sales.creator_video_gmv", kind: "money" },
  { label: "GMV LIVE kreator", key: "sales.creator_live_gmv", kind: "money" },
  { label: "GMV video toko", key: "sales.seller_video_gmv", kind: "money" },
  { label: "GMV LIVE toko", key: "sales.seller_live_gmv", kind: "money" },
];

export const SHOP_DAILY: Column[] = [
  { label: "Tanggal", key: "start_date" },
  { label: "GMV", key: "sales.gmv", kind: "money" },
  { label: "Pesanan", key: "sales.orders_count", kind: "number" },
  { label: "Terjual", key: "sales.items_sold", kind: "number" },
  { label: "Pengunjung", key: "traffic.avg_visitors", kind: "number" },
  { label: "Klik produk", key: "traffic.product_clicks", kind: "number" },
];

export function pick(row: unknown, key: string): unknown {
  return key.split(".").reduce<unknown>((value, part) => (value && typeof value === "object" ? (value as Record<string, unknown>)[part] : undefined), row);
}

// The keyword ranking's fields are not documented, so show whatever the rows carry.
export function columnsFor(report: Report, rows: unknown[]): Column[] {
  if (COLUMNS[report]) return COLUMNS[report]!;
  const keys = [...new Set(rows.flatMap((row) => (row && typeof row === "object" ? Object.keys(row) : [])))];
  return keys.map((key) => ({ label: key.replace(/_/g, " "), key }));
}

export function formatValue(value: unknown, kind: Kind = "text"): string {
  if (value === undefined || value === null || value === "") return "–";
  if (kind === "money" && typeof value === "object") {
    const { amount, currency } = value as { amount?: string; currency?: string };
    if (amount === undefined) return "–";
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: currency || "IDR", maximumFractionDigits: currency && currency !== "IDR" ? 2 : 0 }).format(Number(amount));
  }
  if (kind === "percent") return `${(Number(value) * 100).toLocaleString("id-ID", { maximumFractionDigits: 2 })}%`;
  if (kind === "number") return Number(value).toLocaleString("id-ID");
  if (kind === "time" && typeof value === "number") return new Date(value * 1000).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });
  if (kind === "names" && Array.isArray(value)) return value.map((item) => (item as { product_name?: string }).product_name).filter(Boolean).join(", ") || "–";
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}
