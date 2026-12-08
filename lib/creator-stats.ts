/**
 * Creator statistics for the admin: which TikTok / Instagram account a creator linked, and a few honest figures
 * from their recent public posts. Only numbers are kept; contact details the scrapers return are dropped.
 */

export type StatPlatform = "tiktok" | "instagram";
export type Handles = Partial<Record<StatPlatform, string>>;

export const TIKTOK_PROFILE_ACTOR = "apidojo~tiktok-profile-scraper";
export const INSTAGRAM_PROFILE_ACTOR = "apify~instagram-profile-scraper";
/** Figures describe the posts of this many days. */
export const WINDOW_DAYS = 30;
/** TikTok videos younger than this are left out: their views are still coming in. */
export const SETTLE_DAYS = 2;
/**
 * Some accounts upload dozens of videos a day, so the month is read in slices with a limit each: the figures stay
 * spread over the whole month and one account costs at most TIKTOK_SLICES * POSTS_PER_SLICE videos.
 */
export const TIKTOK_SLICES = 5;
export const POSTS_PER_SLICE = 30;
/** Most USD one account can cost per refresh (TikTok at the limit, plus Instagram). */
export const MAX_USD_PER_CREATOR = 0.05;
/** Instagram's profile scraper returns only this many recent posts. */
export const INSTAGRAM_POSTS = 12;
/** One account is fetched at most this often, which also bounds the spend. */
export const STATS_REFRESH_DAYS = 7;
export const STATS_BATCH = 3;

export type CreatorStat = {
  profile_id: string;
  platform: StatPlatform;
  handle: string;
  followers: number | null;
  median_views: number | null;
  engagement_percent: number | null;
  posts_counted: number;
  note: string | null;
  fetched_at: string;
  /** Days covered. Null marks an older measurement taken from the 12 latest posts. */
  window_days: number | null;
};
export type Figures = Pick<CreatorStat, "followers" | "median_views" | "engagement_percent" | "posts_counted" | "note">;
/** An account the admin looked up directly; its owner need not be registered. */
export type AccountCheck = Omit<CreatorStat, "profile_id">;
export const HANDLE_PATTERN = /^[a-z0-9._]{2,30}$/;

const NOT_ACCOUNTS = new Set(["p", "reel", "reels", "explore", "stories", "tv", "accounts", "share"]);

export function handleFromUrl(url: string | null | undefined): { platform: StatPlatform; handle: string } | null {
  if (!url) return null;
  const tiktok = url.match(/^(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@([A-Za-z0-9._]{2,30})/i);
  if (tiktok) return { platform: "tiktok", handle: tiktok[1].toLowerCase() };
  const instagram = url.match(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([A-Za-z0-9._]{2,30})\/?(?:[?#]|$)/i);
  if (instagram && !NOT_ACCOUNTS.has(instagram[1].toLowerCase())) return { platform: "instagram", handle: instagram[1].toLowerCase() };
  return null;
}

/** What the admin typed: a username (with or without @) for the chosen platform, or a profile link, which decides the platform itself. */
export function parseAccountInput(text: string, platform: StatPlatform): { platform: StatPlatform; handle: string } | null {
  const value = text.trim();
  if (/(tiktok|instagram)\.com\//i.test(value)) return handleFromUrl(value);
  const handle = value.replace(/^@/, "").toLowerCase();
  return HANDLE_PATTERN.test(handle) ? { platform, handle } : null;
}

export type LinkRow = { profile_id: string; url: string | null; block_type: string | null; content: { items?: { url?: string }[] } | null };

/** The first TikTok and Instagram account on each profile: social icons first, then ordinary links, in page order. */
export function handlesByProfile(links: LinkRow[]): Map<string, Handles> {
  const result = new Map<string, Handles>();
  const ordered = [...links].sort((a, b) => Number(b.block_type === "social") - Number(a.block_type === "social"));
  for (const link of ordered) {
    const urls = link.block_type === "social" ? (link.content?.items ?? []).map((item) => item.url) : [link.url];
    for (const url of urls) {
      const found = handleFromUrl(url);
      if (!found) continue;
      const handles = result.get(link.profile_id) ?? {};
      handles[found.platform] ??= found.handle;
      result.set(link.profile_id, handles);
    }
  }
  return result;
}

/** Median, not average: one viral video must not stand for what a brand can usually expect. */
export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}

type Raw = Record<string, unknown>;
const count = (value: unknown): number | null => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null);
const percent = (part: number, whole: number) => Math.round((part / whole) * 10_000) / 100;
const empty = (note: string): Figures => ({ followers: null, median_views: null, engagement_percent: null, posts_counted: 0, note });
const DAY = 86_400_000;
const UNREADABLE = "Tidak ada video publik, akun privat, atau username salah";

/** Date ranges that together cover the window. `until` is the first day included, `since` the first day excluded (the actor's names). */
export function tiktokSlices(now: Date): { until: string; since: string }[] {
  const day = (ago: number) => new Date(now.getTime() - ago * DAY).toISOString().slice(0, 10);
  const edge = (i: number) => Math.round(WINDOW_DAYS - (i * (WINDOW_DAYS - SETTLE_DAYS)) / TIKTOK_SLICES);
  return Array.from({ length: TIKTOK_SLICES }, (_, i) => ({ until: day(edge(i)), since: day(edge(i + 1)) }));
}

const videosOf = (items: unknown[], handle: string) =>
  items.filter((item): item is Raw => !!item && typeof item === "object" && String((item as { channel?: { username?: string } }).channel?.username ?? "").toLowerCase() === handle);

/** TikTok: one list of videos per slice; engagement = (likes + comments + shares) / views over all of them. */
export function tiktokFigures(slices: unknown[][], handle: string): Figures {
  const perSlice = slices.map((items) => videosOf(items, handle));
  const posts = perSlice.flat();
  if (posts.length === 0) return empty(UNREADABLE);
  const views = posts.map((post) => count(post.views)).filter((n): n is number => n !== null);
  const totalViews = views.reduce((sum, n) => sum + n, 0);
  const reactions = posts.reduce((sum, post) => sum + (count(post.likes) ?? 0) + (count(post.comments) ?? 0) + (count(post.shares) ?? 0), 0);
  const sampled = perSlice.some((list) => list.length >= POSTS_PER_SLICE);
  return {
    followers: count((posts[posts.length - 1].channel as Raw).followers),
    median_views: median(views),
    engagement_percent: totalViews > 0 ? percent(reactions, totalViews) : null,
    posts_counted: posts.length,
    note: sampled ? `Sangat sering unggah: sampel ${posts.length} video` : null,
  };
}

/** For an account with nothing in the window: its latest video still tells the followers and why it is empty. */
export function tiktokQuietFigures(latest: unknown[], handle: string, now: Date): Figures {
  const post = videosOf(latest, handle)[0];
  if (!post) return empty(UNREADABLE);
  const uploaded = count(post.uploadedAt);
  const fresh = uploaded !== null && now.getTime() - uploaded * 1000 < (SETTLE_DAYS + 1) * DAY;
  return { ...empty(fresh ? "Baru unggah beberapa hari ini, belum bisa dinilai" : `Tidak ada video dalam ${WINDOW_DAYS} hari terakhir`), followers: count((post.channel as Raw).followers) };
}

/** Instagram gives no reliable view counts, so engagement = typical (likes + comments) of a recent post / followers. */
export function instagramFigures(items: unknown[], handle: string, now: Date): Figures {
  const profile = items.find((item): item is Raw => !!item && typeof item === "object" && String((item as Raw).username ?? "").toLowerCase() === handle);
  const followers = count(profile?.followersCount);
  if (!profile || followers === null) return empty("Akun tidak ditemukan");
  if (profile.private === true) return { ...empty("Akun privat"), followers };
  const latest = (Array.isArray(profile.latestPosts) ? (profile.latestPosts as Raw[]) : []).filter((post) => !post.isPinned).slice(0, INSTAGRAM_POSTS);
  const posts = latest.filter((post) => now.getTime() - Date.parse(String(post.timestamp)) < WINDOW_DAYS * DAY);
  if (posts.length === 0) return { ...empty(`Tidak ada postingan dalam ${WINDOW_DAYS} hari terakhir`), followers };
  // Hidden like counts come back as -1 and are left out.
  const reactions = posts.filter((post) => count(post.likesCount) !== null).map((post) => (count(post.likesCount) ?? 0) + (count(post.commentsCount) ?? 0));
  const typical = median(reactions);
  const note = posts.length >= INSTAGRAM_POSTS ? `Dari ${INSTAGRAM_POSTS} postingan terbaru (batas Instagram)` : null;
  return { followers, median_views: null, engagement_percent: typical !== null && followers > 0 ? percent(typical, followers) : null, posts_counted: reactions.length, note };
}
