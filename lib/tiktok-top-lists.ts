// Safe to use in the browser: no server code here.
// TikTok Shop's best selling videos and affiliate creators in Indonesia, as the daily job saves them.

export const TOP_KINDS = ["videos", "creators"] as const;
export type TopKind = (typeof TOP_KINDS)[number];
export const TOP_SLOTS = ["1D", "7D", "30D"] as const;
export type TopSlot = (typeof TOP_SLOTS)[number];

type Money = { gmv_min: number | null; gmv_max: number | null };
export type TopVideo = Money & {
  rank: number;
  id: string;
  name: string;
  views: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  /** Seconds since 1970. */
  published: number | null;
  /** `category` is the name in API_CATEGORIES; empty when TikTok does not tell. */
  products: { id: string; name: string; category?: string; image?: string }[];
};
export type TopCreator = Money & { rank: number; username: string; name: string; followers: number | null; likes: number | null; avatar?: string };

/** "IDR5124493703.96~IDR10794632912.56" -> [5124493703.96, 10794632912.56] */
export function gmvRange(text: string | undefined): [number | null, number | null] {
  const numbers = (text ?? "").replace(/,/g, "").match(/\d+(\.\d+)?/g)?.map(Number) ?? [];
  return [numbers[0] ?? null, numbers[1] ?? numbers[0] ?? null];
}

type Raw = Record<string, unknown>;
const text = (value: unknown) => (typeof value === "string" || typeof value === "number" ? String(value) : "");
// A figure TikTok leaves out stays unknown; it is not zero.
const count = (value: unknown) => (text(value) !== "" && Number.isFinite(Number(value)) ? Number(value) : null);
const money = (raw: Raw): Money => {
  const [gmv_min, gmv_max] = gmvRange(text(raw.gmv_range));
  return { gmv_min, gmv_max };
};

export function toTopVideo(raw: Raw): TopVideo | null {
  const id = text(raw.id);
  if (!/^\d+$/.test(id)) return null;
  const products = Array.isArray(raw.product_infos) ? (raw.product_infos as Raw[]) : [];
  return {
    rank: count(raw.rank) ?? 0,
    id,
    name: text(raw.nick_name),
    ...money(raw),
    views: count(raw.views),
    likes: count(raw.likes),
    comments: count(raw.comments),
    shares: count(raw.shares),
    published: count(raw.publish_time),
    products: products.map((item) => ({ id: text(item.product_id), name: text(item.product_name) })).filter((item) => /^\d+$/.test(item.id)),
  };
}

export function toTopCreator(raw: Raw): TopCreator | null {
  const username = text(raw.user_name);
  const name = text(raw.nick_name) || username;
  if (!name) return null;
  return { rank: count(raw.rank) ?? 0, username: /^[\w.]+$/.test(username) ? username : "", name, ...money(raw), followers: count(raw.followers_count), likes: count(raw.likes_count) };
}
