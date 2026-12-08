/**
 * TikTok Shop sales of one account, for the admin: the videos that sold most in the last 30 days.
 * The money figures are the data provider's estimates, not TikTok's own accounting.
 */
export const SALES_ACTOR = "lergassy~tiktok-shop-videos-scraper";
/** The actor bills at least 25 videos per account, so ask for exactly that many. */
export const SALES_VIDEOS = 25;
/** Spending ceiling of one lookup; a first lookup costs about US$0.15, a repeat less. */
export const SALES_MAX_USD = 0.2;
export const SALES_COST_LABEL = "± US$0,15";
export const SALES_REFRESH_DAYS = 7;
/** Only to give a feel for the size in rupiah. */
export const RUPIAH_PER_USD = 16_000;
export const SALES_COLUMNS = "handle,creator_id,videos_counted,revenue_usd,ad_revenue_usd,views,ad_videos,top_videos,note,fetched_at";

export type SalesVideo = { url: string; title: string; revenue_usd: number; views: number; is_ad: boolean; published_at: string };
export type AccountSales = {
  handle: string;
  creator_id: string | null;
  videos_counted: number;
  revenue_usd: number | null;
  ad_revenue_usd: number | null;
  views: number | null;
  ad_videos: number;
  top_videos: SalesVideo[];
  note: string | null;
  fetched_at: string;
};

export type SalesResult =
  | { kind: "ok"; sales: Omit<AccountSales, "fetched_at"> }
  /** Nothing worth keeping: say why and let the admin try again. */
  | { kind: "failed"; reason: string };

type Raw = Record<string, unknown>;
const amount = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0);
const money = (value: number) => Math.round(value * 100) / 100;
const videoUrl = (value: unknown) => (typeof value === "string" && value.startsWith("https://www.tiktok.com/") ? value : "");

export function salesFigures(items: unknown[], handle: string): SalesResult {
  const rows = items.filter((item): item is Raw => !!item && typeof item === "object");
  const videos = rows.filter((row) => row.type === "video");
  const mine = videos.filter((row) => String(row.creatorUsername ?? "").toLowerCase() === handle);
  if (mine.length === 0) {
    const text = rows.map((row) => String(row.notice ?? row.error ?? row.message ?? "")).join(" ");
    if (/not found/i.test(text)) return { kind: "failed", reason: "Akun ini tidak ditemukan di data TikTok Shop." };
    if (videos.length > 0) return { kind: "failed", reason: "Username akun ini tampaknya berubah." };
    if (rows.some((row) => row.type === "error")) return { kind: "failed", reason: "Sumber data sedang bermasalah. Coba lagi nanti." };
    return {
      kind: "ok",
      sales: { handle, creator_id: null, videos_counted: 0, revenue_usd: 0, ad_revenue_usd: 0, views: 0, ad_videos: 0, top_videos: [], note: "Tidak ada video berjualan dalam 30 hari terakhir" },
    };
  }
  // The backup source has no US dollar revenue outside the US; zero would read as "sells nothing".
  if (mine.every((row) => typeof row.revenue !== "number")) return { kind: "failed", reason: "Angka omzet sedang tidak tersedia. Coba lagi nanti." };
  const sorted = [...mine].sort((a, b) => amount(b.revenue) - amount(a.revenue));
  return {
    kind: "ok",
    sales: {
      handle,
      creator_id: /^\d+$/.test(String(sorted[0].creatorId)) ? String(sorted[0].creatorId) : null,
      videos_counted: sorted.length,
      revenue_usd: money(sorted.reduce((sum, row) => sum + amount(row.revenue), 0)),
      // The source caps the ad share of a video at 80%, so this is a lower bound.
      ad_revenue_usd: money(sorted.reduce((sum, row) => sum + (amount(row.revenue) * Math.min(amount(row.adRevenueSharePercent), 100)) / 100, 0)),
      views: sorted.reduce((sum, row) => sum + amount(row.views), 0),
      ad_videos: sorted.filter((row) => row.isAd === true).length,
      top_videos: sorted.slice(0, 5).map((row) => ({
        url: videoUrl(row.url),
        title: String(row.title ?? "").slice(0, 140),
        revenue_usd: money(amount(row.revenue)),
        views: amount(row.views),
        is_ad: row.isAd === true,
        published_at: String(row.publishedAt ?? "").slice(0, 10),
      })),
      note: null,
    },
  };
}
