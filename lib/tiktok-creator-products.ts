// Products of open collaborations, searched as the connected creator, best selling first.
// Docs: partner.tiktokshop.com/docv2 ("Search Open Collaboration Products").
import { shopPost, type AppKeys } from "@/lib/tiktok-shop";

export const SEARCH_PATH = "/affiliate_creator/202405/open_collaborations/products/search";
export const TEST_CATEGORY = { id: "601755", name: "Komputer & Peralatan Kantor" };
const PAGE_SIZE = 20;

type Money = { currency?: string; minimum_amount?: string };
type RawProduct = {
  id: string;
  title?: string;
  shop?: { name?: string };
  units_sold?: number;
  sales_price?: Money;
  original_price?: Money;
  commission?: { rate?: number };
  detail_link?: string;
  main_image_url?: string;
  sale_region?: string;
  category_chains?: { local_name?: string }[];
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
  link: string;
  image: string;
  region: string;
  category: string;
};

export function toCreatorProduct(raw: RawProduct): CreatorProduct {
  const price = raw.sales_price ?? raw.original_price;
  return {
    id: raw.id,
    title: raw.title ?? "",
    shop: raw.shop?.name ?? "",
    sold: raw.units_sold ?? null,
    price: price?.minimum_amount ?? null,
    currency: price?.currency ?? "",
    commission: typeof raw.commission?.rate === "number" ? raw.commission.rate / 100 : null,
    link: raw.detail_link?.startsWith("https://") ? raw.detail_link : "",
    image: raw.main_image_url?.startsWith("https://") ? raw.main_image_url : "",
    region: raw.sale_region ?? "",
    category: (raw.category_chains ?? []).map((item) => item.local_name).filter(Boolean).join(" > "),
  };
}

/** Reads pages until there are `limit` products or TikTok has no more. */
export async function searchTopProducts(config: AppKeys, accessToken: string, categoryId: string, limit = 100) {
  const products: CreatorProduct[] = [];
  const seen = new Set<string>();
  let pageToken = "";
  for (let page = 0; page < Math.ceil(limit / PAGE_SIZE) && products.length < limit; page++) {
    const params: Record<string, string> = { page_size: String(PAGE_SIZE), sort_field: "units_sold", sort_order: "DESC" };
    if (pageToken) params.page_token = pageToken;
    const data = (await shopPost(config, accessToken, SEARCH_PATH, params, { category: { id: categoryId } })) as { products?: RawProduct[]; next_page_token?: string } | undefined;
    for (const raw of data?.products ?? []) {
      if (seen.has(raw.id)) continue;
      seen.add(raw.id);
      products.push(toCreatorProduct(raw));
    }
    pageToken = data?.next_page_token ?? "";
    if (!pageToken) break;
  }
  return products.slice(0, limit);
}
