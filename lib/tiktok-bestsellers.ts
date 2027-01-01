// TikTok's bestseller rankings (server only): needs the connected shop; the affiliate details need the creator.
import { fetchProductsByIds } from "@/lib/tiktok-creator-products";
import { shopGet, ShopApiError, type AppKeys } from "@/lib/tiktok-shop";
import { addDays, dateFromError } from "@/lib/tiktok-shop-reports";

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

/** "IDR5124493703.96~IDR10794632912.56" -> [5124493703.96, 10794632912.56] */
export function gmvRange(text: string | undefined): [number | null, number | null] {
  const numbers = (text ?? "").replace(/,/g, "").match(/\d+(\.\d+)?/g)?.map(Number) ?? [];
  return [numbers[0] ?? null, numbers[1] ?? numbers[0] ?? null];
}

/** The ranking ending yesterday, or on the newest date TikTok has. */
export async function fetchBestsellers(config: AppKeys, token: string, cipher: string, slot: Slot, categoryId: string, today: string) {
  const ask = (date: string) => {
    const params: Record<string, string> = { date, time_slot: slot, currency: "LOCAL", shop_cipher: cipher };
    if (categoryId) params.category_id = categoryId;
    return shopGet(config, token, BESTSELLER_PATH, params) as Promise<{ products?: RawBestseller[] } | undefined>;
  };
  let until = addDays(today, -1);
  let data;
  try {
    data = await ask(until);
  } catch (error) {
    const newest = error instanceof ShopApiError ? dateFromError(error.message, until) : null;
    if (!newest) throw error;
    until = newest;
    data = await ask(until);
  }
  return { until, products: data?.products ?? [] };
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
