/**
 * Riset Produk "Tren minggu ini": trending hashtags and top organic videos in Indonesia, from TikTok Creative Center.
 */

export const TREND_ACTOR = "data_xplorer~tiktok-trends";
/** Video cover links expire after 7 days, so a new set is fetched a day earlier. */
export const TREND_REFRESH_DAYS = 6;

/** industryId filters hashtags, contentTag filters videos (TikTok uses two different lists). */
export const TREND_SEGMENTS = [
  { key: "semua", label: "Semua", industryId: "", contentTag: "" },
  { key: "fashion", label: "Fashion", industryId: "22000000000", contentTag: "11003" },
  { key: "kecantikan", label: "Kecantikan", industryId: "14000000000", contentTag: "11002" },
  { key: "makanan", label: "Makanan & Minuman", industryId: "27000000000", contentTag: "11010" },
] as const;

export type TrendKind = "hashtag" | "video";
export type TrendSegment = (typeof TREND_SEGMENTS)[number];

export type TrendHashtag = { rank: number; tag: string; posts: number | null; views: number | null; direction: "up" | "down" | "stable"; url: string };
export type TrendVideo = { rank: number; title: string; handle: string; views: number | null; engagement_percent: number | null; url: string; cover: string | null; posted_on: string | null };
export type TrendRow = { kind: TrendKind; segment: string; items: TrendHashtag[] | TrendVideo[]; fetched_at: string };

export function trendInput(kind: TrendKind, segment: TrendSegment) {
  return kind === "hashtag"
    ? { trendType: "hashtags", countryCode: "ID", hashtagPeriod: "7", industryId: segment.industryId, maxItems: 20 }
    : { trendType: "videos", videoCountry: "ID", videoPeriod: "7", videoContentTag: segment.contentTag, videoOrderBy: "1", videoOrganicOnly: true, maxItems: 12 };
}

type Raw = Record<string, unknown>;
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const number = (value: unknown) => {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
};
const tiktokLink = (value: unknown) => (/^https:\/\/www\.tiktok\.com\//.test(text(value)) ? text(value) : null);
const objects = (items: unknown[]) => items.filter((item): item is Raw => !!item && typeof item === "object");

export function normalizeHashtags(items: unknown[]): TrendHashtag[] {
  return objects(items).flatMap((raw, index) => {
    const tag = text(raw.Hashtag).replace(/^#/, "");
    const url = tiktokLink(raw["TikTok URL"]);
    if (!tag || !url) return [];
    const direction = raw["Trend Direction"] === "up" || raw["Trend Direction"] === "down" ? raw["Trend Direction"] : "stable";
    return [{ rank: number(raw.Rank) ?? index + 1, tag, posts: number(raw.Posts), views: number(raw["Video Views"]), direction, url }];
  });
}

export function normalizeVideos(items: unknown[]): TrendVideo[] {
  return objects(items).flatMap((raw, index) => {
    const url = tiktokLink(raw["Video TikTok URL"]);
    if (!url) return [];
    const metrics = new Map((Array.isArray(raw.Metrics) ? (raw.Metrics as Raw[]) : []).map((metric) => [metric?.metric, number(metric?.value)]));
    const engagement = metrics.get("Engagement Rate");
    const cover = text(raw.Cover);
    return [
      {
        rank: number(raw["Video Rank"]) ?? index + 1,
        title: text(raw.Title).slice(0, 300),
        handle: text(raw["Author Handle"]),
        // Views inside the 7-day window without paid promotion.
        views: metrics.get("Organic Views") ?? number(raw.Views),
        engagement_percent: engagement == null ? null : Math.round(engagement * 10_000) / 100,
        url,
        cover: cover.startsWith("https://") ? cover : null,
        posted_on: text(raw["Create Time"]).slice(0, 10) || null,
      },
    ];
  });
}

/** Which of the segment lists are missing or old enough to fetch again. */
export function dueTrends(state: { kind: string; segment: string; fetched_at: string }[], now = new Date()): { kind: TrendKind; segment: TrendSegment }[] {
  // Half a day of slack: the daily job never fires at exactly the same second.
  const cutoff = now.getTime() - (TREND_REFRESH_DAYS - 0.5) * 86_400_000;
  return (["hashtag", "video"] as const).flatMap((kind) =>
    TREND_SEGMENTS.filter((segment) => {
      const row = state.find((entry) => entry.kind === kind && entry.segment === segment.key);
      return !row || new Date(row.fetched_at).getTime() < cutoff;
    }).map((segment) => ({ kind, segment })),
  );
}
