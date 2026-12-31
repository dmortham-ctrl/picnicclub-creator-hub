// Products of open collaborations, searched as the connected creator, best selling first.
// Docs: partner.tiktokshop.com/docv2 ("Search Open Collaboration Products").
import { shopPost, type AppKeys } from "@/lib/tiktok-shop";

export const SEARCH_PATH = "/affiliate_creator/202405/open_collaborations/products/search";
/** Category ids seen in TikTok's answers; the others are looked up with DISCOVERY_KEYWORDS. */
export const KNOWN_CATEGORY_IDS: Record<string, string> = { "Computers & Office Equipment": "601755" };

/** The API has no category list for creators, so a category's id is read from products found by these words. */
export const DISCOVERY_KEYWORDS: Record<string, string[]> = {
  "Textiles & Soft Furnishings": ["sprei", "gorden", "karpet"],
  "Household Appliances": ["kipas angin", "rice cooker", "setrika"],
  Shoes: ["sepatu", "sandal", "sneakers"],
  "Computers & Office Equipment": ["keyboard", "printer"],
  "Pet Supplies": ["makanan kucing", "pasir kucing", "anjing"],
  "Sports & Outdoor": ["raket", "sepeda", "tenda camping"],
  "Toys & Hobbies": ["mainan anak", "puzzle", "boneka"],
  Furniture: ["lemari", "kursi", "meja"],
  "Tools & Hardware": ["obeng", "mesin bor", "tang"],
  "Home Improvement": ["wallpaper dinding", "lampu led", "kran air"],
  "Automotive & Motorcycle": ["helm", "oli motor", "aksesoris motor"],
  "Fashion Accessories": ["topi", "kacamata", "ikat pinggang"],
  Health: ["vitamin", "suplemen", "masker kesehatan"],
  "Books, Magazines & Audio": ["buku", "novel", "al quran"],
  "Kids' Fashion": ["baju anak", "celana anak", "setelan anak"],
  "Pre-Owned": ["preloved", "barang bekas", "second"],
  Collectibles: ["action figure", "photocard", "koleksi"],
  "Jewelry Accessories & Derivatives": ["cincin emas", "logam mulia", "perhiasan"],
};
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
  category_chains?: { id?: string; local_name?: string }[];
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
};

// TikTok can answer "0" for a price it does not have, so take the first real amount.
const amount = (value: string | undefined) => (Number(value) > 0 ? Number(value) : null);

export function toCreatorProduct(raw: RawProduct): CreatorProduct {
  const prices = [raw.sales_price, raw.original_price];
  const source = prices.find((item) => amount(item?.minimum_amount) !== null) ?? prices.find(Boolean);
  const price = amount(source?.minimum_amount);
  const rate = typeof raw.commission?.rate === "number" ? raw.commission.rate / 100 : null;
  return {
    id: raw.id,
    title: raw.title ?? "",
    shop: raw.shop?.name ?? "",
    sold: raw.units_sold ?? null,
    price: price === null ? null : String(price),
    currency: source?.currency ?? "",
    commission: rate,
    earning: amount(raw.commission?.amount) ?? (price !== null && rate !== null ? (price * rate) / 100 : null),
    link: raw.detail_link?.startsWith("https://") ? raw.detail_link : "",
    image: raw.main_image_url?.startsWith("https://") ? raw.main_image_url : "",
    region: raw.sale_region ?? "",
    category: (raw.category_chains ?? []).map((item) => item.local_name).filter(Boolean).join(" > "),
  };
}

/**
 * One page, best selling first: of a category, or of a title keyword (to look up category ids). One call to TikTok,
 * so the page can pace itself and retry when TikTok limits the rate.
 */
export async function searchPage(config: AppKeys, accessToken: string, filter: { categoryId: string } | { keyword: string }, pageToken = "") {
  const params: Record<string, string> = { page_size: String(PAGE_SIZE), sort_field: "units_sold", sort_order: "DESC" };
  if (pageToken) params.page_token = pageToken;
  const body = "categoryId" in filter ? { category: { id: filter.categoryId } } : { title_keywords: [filter.keyword] };
  const data = (await shopPost(config, accessToken, SEARCH_PATH, params, body)) as { products?: RawProduct[]; next_page_token?: string } | undefined;
  const raws = data?.products ?? [];
  const ids: Record<string, string> = {};
  for (const raw of raws) {
    const top = raw.category_chains?.[0];
    if (top?.id && top.local_name) ids[top.local_name] = top.id;
  }
  return { products: raws.map(toCreatorProduct), ids, next: data?.next_page_token ?? "" };
}
