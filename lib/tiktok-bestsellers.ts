// TikTok's bestseller rankings (server only): needs the connected shop; the affiliate details need the creator.
import { API_CATEGORIES } from "@/lib/tiktok-creator-categories";
import { fetchProductsByIds } from "@/lib/tiktok-creator-products";
import { shopGet, ShopApiError, type AppKeys } from "@/lib/tiktok-shop";
import { addDays, dateFromError } from "@/lib/tiktok-shop-reports";
import { gmvRange, toTopCreator, toTopVideo, type TopKind, type TopSlot, type TopVideo } from "@/lib/tiktok-top-lists";

export const BESTSELLER_PATH = "/analytics/202511/products/bestselling";
export const SLOTS = ["7D", "30D"] as const;
export type Slot = (typeof SLOTS)[number];

type RawBestseller = {
  id: string;
  rank: number;
  name?: string;
  shop_name?: string;
  rating?: string;
  gmv_range?: string;
  product_image?: { urls?: string[]; thumb_urls?: string[] };
};

/** A ranking ending yesterday, or on the newest date TikTok has. */
async function newest(today: string, config: AppKeys, token: string, path: string, params: Record<string, string>) {
  const ask = (date: string) => shopGet(config, token, path, { date, currency: "LOCAL", ...params }) as Promise<Record<string, unknown> | undefined>;
  let until = addDays(today, -1);
  let data;
  try {
    data = await ask(until);
  } catch (error) {
    const available = error instanceof ShopApiError ? dateFromError(error.message, until) : null;
    if (!available) throw error;
    until = available;
    data = await ask(until);
  }
  return { until, data: data ?? {} };
}

export async function fetchBestsellers(config: AppKeys, token: string, cipher: string, slot: Slot, categoryId: string, today: string) {
  const params: Record<string, string> = { time_slot: slot, shop_cipher: cipher };
  if (categoryId) params.category_id = categoryId;
  const { until, data } = await newest(today, config, token, BESTSELLER_PATH, params);
  return { until, products: (data.products as RawBestseller[] | undefined) ?? [] };
}

/** The best selling videos, or the best selling affiliate creators. */
export async function fetchTop(config: AppKeys, token: string, cipher: string, kind: TopKind, slot: TopSlot, today: string) {
  const params: Record<string, string> = { time_slot: slot, shop_cipher: cipher };
  if (kind === "creators") params.author_type = "AFFILIATE";
  const { until, data } = await newest(today, config, token, `/analytics/202511/${kind}/bestselling`, params);
  const raw = (data[kind] as Record<string, unknown>[] | undefined) ?? [];
  return { until, items: raw.map((item) => (kind === "videos" ? toTopVideo(item) : toTopCreator(item))).filter((item) => item !== null) };
}

/** The videos with each product's first-level category and photo: the video ranking itself has neither, nor a cover. */
export async function withCategories(config: AppKeys, token: string, videos: TopVideo[]) {
  const ids = [...new Set(videos.flatMap((video) => video.products.map((product) => product.id)))];
  const details = new Map((await fetchProductsByIds(config, token, ids)).map((item) => [item.id, item]));
  return videos.map((video) => ({
    ...video,
    products: video.products.map((product) => {
      const known = details.get(product.id);
      return { ...product, category: API_CATEGORIES.find((item) => item.id === known?.root)?.name ?? "", image: known?.image ?? "" };
    }),
  }));
}

const secure = (url: string | undefined) => (url?.startsWith("https://") ? url : "");

/** Ranking rows with price, commission and running total where the affiliate API knows the product. */
export async function withAffiliateDetails(config: AppKeys, token: string, products: RawBestseller[]) {
  const details = new Map((await fetchProductsByIds(config, token, products.map((item) => item.id))).map((item) => [item.id, item]));
  return products.map((item) => {
    const known = details.get(item.id);
    const [gmv_min, gmv_max] = gmvRange(item.gmv_range);
    return {
      rank: item.rank,
      id: item.id,
      title: item.name ?? "",
      shop: item.shop_name ?? "",
      image: known?.image || secure(item.product_image?.urls?.[0]) || secure(item.product_image?.thumb_urls?.[0]),
      rating: Number(item.rating) > 0 ? Number(item.rating) : null,
      gmv_min,
      gmv_max,
      // TikTok also describes products without a commission; those cannot be promoted as an affiliate.
      open: (known?.commission ?? 0) > 0,
      price: known?.price ?? null,
      commission: known?.commission ?? null,
      earning: known?.earning ?? null,
      total: known?.sold ?? null,
    };
  });
}
