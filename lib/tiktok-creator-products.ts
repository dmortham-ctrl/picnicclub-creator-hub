// Products of open collaborations, searched as the connected creator, best selling first.
// Docs: partner.tiktokshop.com/docv2 ("Search Open Collaboration Products").
import { shopPost, type AppKeys } from "@/lib/tiktok-shop";

export const SEARCH_PATH = "/affiliate_creator/202405/open_collaborations/products/search";
export const PAGE_SIZE = 20;

type Money = { currency?: string; minimum_amount?: string };
type RawProduct = {
  id: string;
  title?: string;
  shop?: { name?: string };
  units_sold?: number;
  sales_price?: Money;
  original_price?: Money;
  commission?: { rate?: number; amount?: string };
  detail_link?: string;
  main_image_url?: string;
  sale_region?: string;
  category_chains?: { id?: string; parent_id?: string; local_name?: string }[];
};

export type CreatorProduct = {
  id: string;
  title: string;
  shop: string;
  sold: number | null;
  price: string | null;
  currency: string;
  /** Percent. TikTok sends hundredths of a percent. */
  commission: number | null;
  /** Commission for one sale, in `currency`. */
  earning: number | null;
  link: string;
  image: string;
  region: string;
  category: string;
  /** Id of the first-level category. */
  root: string;
};

// TikTok can answer "0" for a price it does not have, so take the first real amount.
const amount = (value: string | undefined) => (Number(value) > 0 ? Number(value) : null);

export function toCreatorProduct(raw: RawProduct): CreatorProduct {
  const sale = amount(raw.sales_price?.minimum_amount);
  const given = amount(raw.commission?.amount);
  const rate = typeof raw.commission?.rate === "number" ? raw.commission.rate / 100 : null;
  // Without a sale price, the commission amount tells it: TikTok works that out from what the buyer pays. The
  // original price is the one before discount, so it is the last resort and no commission is worked out from it.
  const price = sale ?? (given !== null && rate ? Math.round((given * 100) / rate) : null) ?? amount(raw.original_price?.minimum_amount);
  return {
    id: raw.id,
    title: raw.title ?? "",
    shop: raw.shop?.name ?? "",
    sold: raw.units_sold ?? null,
    price: price === null ? null : String(price),
    currency: raw.sales_price?.currency ?? raw.original_price?.currency ?? "",
    commission: rate,
    earning: given ?? (sale !== null && rate ? (sale * rate) / 100 : null),
    link: raw.detail_link?.startsWith("https://") ? raw.detail_link : "",
    image: raw.main_image_url?.startsWith("https://") ? raw.main_image_url : "",
    region: raw.sale_region ?? "",
    category: (raw.category_chains ?? []).map((item) => item.local_name).filter(Boolean).join(" > "),
    root: (raw.category_chains?.find((item) => item.parent_id === "0") ?? raw.category_chains?.[0])?.id ?? "",
  };
}

/** One page of a category, best selling first. One call to TikTok, so the page can pace itself and retry. */
export async function searchPage(config: AppKeys, accessToken: string, categoryId: string, pageToken = "") {
  const params: Record<string, string> = { page_size: String(PAGE_SIZE), sort_field: "units_sold", sort_order: "DESC" };
  if (pageToken) params.page_token = pageToken;
  const data = (await shopPost(config, accessToken, SEARCH_PATH, params, { category: { id: categoryId } })) as { products?: RawProduct[]; next_page_token?: string } | undefined;
  return { products: (data?.products ?? []).map(toCreatorProduct), next: data?.next_page_token ?? "" };
}

export const BY_ID_PATH = "/affiliate_creator/202509/open_collaborations/products";
const IDS_PER_CALL = 50;

/** Details of known products. Products without an open collaboration come back without a commission. */
export async function fetchProductsByIds(config: AppKeys, accessToken: string, ids: string[]) {
  const found: CreatorProduct[] = [];
  for (let at = 0; at < ids.length; at += IDS_PER_CALL) {
    const data = (await shopPost(config, accessToken, BY_ID_PATH, { product_ids: ids.slice(at, at + IDS_PER_CALL).join(",") }, {})) as { products?: RawProduct[] } | undefined;
    found.push(...(data?.products ?? []).map(toCreatorProduct));
  }
  return found;
}
