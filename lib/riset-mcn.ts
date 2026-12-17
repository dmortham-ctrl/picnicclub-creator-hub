/**
 * Riset Produk: turns the product rankings of the MCN's own dashboards (TikTok Shop Partner Center and Shopee MCN
 * Program) into rows for public.research_products. The rows are collected by scripts/tiktok-mcn-collect.js and
 * scripts/shopee-mcn-collect.js on the ranking pages and handed to /userpanel/riset/impor-mcn, so no paid scraper is
 * involved.
 */

import { CATEGORY_TOPS, classifyTitle } from "@/lib/categories";
import { isJunkListing, rescore, topCategory, type ImportContext, type ResearchRow } from "@/lib/research";

export const MCN_SOURCE = "tiktok-partner-center";
export const SHOPEE_SOURCE = "shopee-mcn";

export type McnPlatform = "tiktok" | "shopee";
/** The ranking tabs of both dashboards. "naik" is Shopee's "Trending": it measures something else than TikTok's. */
export type McnList = "bestsellers" | "toprated" | "trending" | "naik" | "terlaris";
export type McnTab = { key: McnList; label: string; icon: string; metric: string };

/** The three ranking tabs of the TikTok dashboard, under the dashboard's own names. */
export const MCN_TABS: McnTab[] = [
  { key: "bestsellers", label: "Bestsellers", icon: "🔥", metric: "Terjual per bulan" },
  { key: "toprated", label: "Top-rated", icon: "👍", metric: "Ulasan positif" },
  { key: "trending", label: "Trending", icon: "📈", metric: "Terjual 7 hari" },
];

/** The two tabs of Shopee's "Leaderboard Produk", each with the period it opens on. */
export const SHOPEE_TABS: McnTab[] = [
  { key: "naik", label: "Trending", icon: "📈", metric: "Kenaikan penjualan 7 hari" },
  { key: "terlaris", label: "Terlaris", icon: "🔥", metric: "Terjual 30 hari" },
];

/** The TikTok dashboard's category row, in its order and wording. */
export const MCN_CATEGORIES = [
  "All",
  "Beauty & Personal Care",
  "Womenswear & Underwear",
  "Modest Fashion",
  "Menswear & Underwear",
  "Food & Beverages",
  "Home Supplies",
  "Baby & Maternity",
  "Phones & Electronics",
  "Kitchenware",
  "Luggage & Bags",
];

/** The Shopee dashboard's category chips, in the order it showed them on 17 December 2026. */
export const SHOPEE_CATEGORIES = [
  "Semua",
  "Perlengkapan Rumah",
  "Ibu & Bayi",
  "Pakaian Pria",
  "Sepatu Wanita",
  "Tas Pria",
  "Perawatan & Kecantikan",
  "Aksesoris Fashion",
  "Sepatu Pria",
  "Pakaian Wanita",
  "Jam Tangan",
  "Handphone & Aksesoris",
  "Fashion Muslim",
  "Tas Wanita",
  "Hewan Peliharaan",
  "Mobil",
  "Voucher",
  "Kesehatan",
  "Elektronik",
  "Olahraga & Outdoor",
  "Motor",
  "Fotografi",
  "Hobi & Koleksi",
  "Buku",
  "Komputer & Aksesoris",
  "Perangkat Audio",
  "Fashion Bayi & Anak",
  "Perlengkapan Game",
  "Makanan & Minuman",
  "Alat Tulis",
];

/** The sub-categories each TikTok category opens into, as its dashboard lists them ("All" is the category itself). */
export const MCN_SUBCATEGORIES: Record<string, string[]> = {
  "Beauty & Personal Care": ["Personal Care Appliances", "Hand & Foot Care", "Skincare", "Bath & Body Care", "Haircare & Styling", "Makeup", "Men's Care", "Nasal & Oral Care", "Eye & Ear Care", "Feminine Care"],
  "Womenswear & Underwear": ["Women's Tops", "Women's Bottoms", "Women's Dresses", "Women's Sleepwear & Loungewear", "Women's Underwear", "Women's Suits & Sets", "Women's Special Clothing"],
  "Modest Fashion": ["Outerwear", "Hijabs", "Women's Islamic Clothing", "Prayer Attire & Equipment", "Islamic Accessories", "Kids' Islamic Clothing", "Men's Islamic Clothing"],
  "Menswear & Underwear": ["Men's Bottoms", "Men's Tops"],
  "Food & Beverages": ["Snacks", "Drinks", "Pantry Food"],
  "Home Supplies": ["Home Decor", "Home Organizers", "Bathroom Supplies", "Miscellaneous Home", "Festive & Party Supplies"],
  "Baby & Maternity": ["Baby Clothing & Shoes", "Baby Care & Health", "Baby Toys", "Baby Travel Gear", "Nursing & Feeding"],
  "Phones & Electronics": ["Phones & Tablets", "Audio & Video", "Mobile Phone Accessories", "Smart & Wearable Devices"],
  Kitchenware: ["Cutlery & Tableware", "Kitchen Utensils & Gadgets", "Drinkware", "Cookware", "Bakeware", "Kitchen Knives", "Tea & Coffeeware"],
  "Luggage & Bags": ["Women's Bags", "Luggage & Travel Bags", "Men's Bags", "Functional Bags"],
};

/** The key a ranking is filed under: the category, or "category/sub-category". */
export const categoryKey = (category: string, sub?: string | null) => (sub ? `${category}/${sub}` : category);

export const MCN_PLATFORMS: { key: McnPlatform; label: string; source: string; tabs: McnTab[]; categories: string[]; commission: string; perSale: string }[] = [
  { key: "tiktok", label: "TikTok Shop", source: MCN_SOURCE, tabs: MCN_TABS, categories: MCN_CATEGORIES, commission: "Komisi affiliate", perSale: "Komisi per penjualan" },
  // Shopee states a ceiling ("Komisi hingga"), not the rate every sale earns.
  { key: "shopee", label: "Shopee", source: SHOPEE_SOURCE, tabs: SHOPEE_TABS, categories: SHOPEE_CATEGORIES, commission: "Komisi hingga", perSale: "Per penjualan, hingga" },
];

export const mcnPlatform = (key: string) => MCN_PLATFORMS.find((platform) => platform.key === key) ?? MCN_PLATFORMS[0];

/** The "Platform" filter of Shopee's leaderboard: each choice has its own ranking. "" is "Semua". */
export const SHOPEE_CHANNELS = [
  { key: "", label: "Semua" },
  { key: "live", label: "Shopee Live" },
  { key: "video", label: "Shopee Video" },
  { key: "sosial", label: "Media Sosial" },
] as const;
export type ShopeeChannel = (typeof SHOPEE_CHANNELS)[number]["key"];

/** Its "Harga" filter, offered for TikTok Shop too. The panel applies it to the ranked products it has. */
export const PRICE_RANGES = [
  { key: "", label: "Semua", above: 0, upTo: Infinity },
  { key: "0-75", label: "0 - 75RB", above: 0, upTo: 75_000 },
  { key: "75-150", label: "75RB - 150RB", above: 75_000, upTo: 150_000 },
  { key: "150-200", label: "150RB - 200RB", above: 150_000, upTo: 200_000 },
  { key: "200", label: ">200RB", above: 200_000, upTo: Infinity },
] as const;
export type PriceRange = (typeof PRICE_RANGES)[number]["key"];

export function inPriceRange(price: number | null, key: PriceRange): boolean {
  if (!key) return true;
  const range = PRICE_RANGES.find((item) => item.key === key)!;
  return price !== null && price > range.above && price <= range.upTo;
}

/** A leaderboard figure as Shopee words it: "8,9RB" -> 8900, "1,2JT" -> 1200000. */
export function parseShopeeCount(text: string | null | undefined): number {
  const match = text?.trim().match(/^([\d.]+(?:,\d+)?)\s*(RB|JT)?\+?$/i);
  if (!match) return 0;
  const unit = match[2]?.toUpperCase();
  return Math.round(Number(match[1].replace(/\./g, "").replace(",", ".")) * (unit === "JT" ? 1_000_000 : unit === "RB" ? 1_000 : 1));
}

/** The figure of a ranking as a number, to order products from different category rankings. */
export function rankingFigure(platform: McnPlatform, text: string | null | undefined): number {
  if (platform === "shopee") return parseShopeeCount(text);
  // TikTok writes "102.3K" sold, or "92.5%" positive on Top-rated.
  return parseCount(text ?? null) ?? (Number.parseFloat(text ?? "") || 0);
}

/** A tab, or a tab under one Shopee platform ("terlaris@live"). */
export type McnListKey = McnList | `${McnList}@${Exclude<ShopeeChannel, "">}`;
export const listKey = (list: McnList, channel: ShopeeChannel = ""): McnListKey => (channel ? `${list}@${channel}` : list);

/** A product's standing in one list: the figure the dashboard shows, and its rank in each category it appears in. */
export type McnRanking = { value: string | null; ranks: Record<string, number> };
export type McnLists = Partial<Record<McnListKey, McnRanking>>;

export const rankOf = (product: { lists?: McnLists | null }, list: McnListKey, category: string): number | undefined => product.lists?.[list]?.ranks[category];

/**
 * A ranking is a snapshot: once a dashboard has delivered, only the newest delivery of each dashboard is shown (plus
 * anything the admin saved, without its old rank). Rows from the earlier scrapers stay in the database, hidden.
 */
export function currentSnapshot<T extends { id: string; source: string; last_scraped_at: string; lists?: McnLists | null }>(rows: T[], saved: Set<string>): T[] {
  const latest = new Map<string, string>();
  for (const row of rows) {
    if (MCN_PLATFORMS.some((platform) => platform.source === row.source) && row.last_scraped_at > (latest.get(row.source) ?? "")) latest.set(row.source, row.last_scraped_at);
  }
  if (!latest.size) return rows;
  return rows
    .filter((row) => latest.has(row.source) && (row.last_scraped_at === latest.get(row.source) || saved.has(row.id)))
    .map((row) => (row.last_scraped_at === latest.get(row.source) ? row : { ...row, lists: null }));
}

/** One line of a ranking table, as the dashboard writes it. */
export type McnItem = {
  id: string;
  title: string;
  image: string | null;
  price: string | null; // "Rp87.407"
  sales: string | null; // the tab's figure: "102.3K" sold, or "92.5%" positive on Top-rated
  list: "bestsellers" | "toprated" | "trending";
  rank: number | null;
  rate: string | null; // hundredths of a percent: "800" = 8%
  shop: string | null;
  shopId: string | null;
  category: string | null; // the ranking's category tab, "All" for the overall list
  sub?: string | null; // the sub-category picked under it, if any
};

/** The dashboard's English category tabs, in our own category names. */
const CATEGORY_NAMES: Record<string, string> = {
  "beauty & personal care": "Kecantikan & Perawatan Pribadi",
  "womenswear & underwear": "Pakaian & Dalaman Wanita",
  "modest fashion": "Fashion Muslim",
  "menswear & underwear": "Pakaian & Dalaman Pria",
  "food & beverages": "Makanan & Minuman",
  "home supplies": "Perlengkapan Rumah",
  "baby & maternity": "Bayi & Ibu Hamil",
  "phones & electronics": "Ponsel & Elektronik",
  kitchenware: "Perlengkapan Dapur",
  "luggage & bags": "Tas & Koper",
  shoes: "Sepatu",
  "sports & outdoor": "Olahraga & Outdoor",
  health: "Kesehatan",
  "automotive & motorcycle": "Otomotif & Motor",
  "toys & hobbies": "Mainan & Hobi",
  "fashion accessories": "Aksesoris Fashion",
  "kids' fashion": "Fashion Anak",
  "textiles & soft furnishings": "Tekstil & Furnitur Lunak",
  "tools & hardware": "Perkakas & Hardware",
  "computers & office equipment": "Komputer & Peralatan Kantor",
  "household appliances": "Peralatan Rumah Tangga",
  furniture: "Furnitur",
  "pet supplies": "Perlengkapan Hewan Peliharaan",
  "home improvement": "Perbaikan Rumah",
  "books, magazines & audio": "Buku, Majalah & Audio",
};

/** "485.7K" -> 485700, "1.2M" -> 1200000, "950" -> 950. */
export function parseCount(text: string | null): number | null {
  const match = text?.trim().match(/^([\d.,]+)\s*([KM])?\+?$/i);
  if (!match) return null;
  const value = Number(match[1].replace(/,/g, ""));
  if (!Number.isFinite(value)) return null;
  const unit = match[2]?.toUpperCase();
  return Math.round(value * (unit === "M" ? 1_000_000 : unit === "K" ? 1_000 : 1));
}

/** "Rp87.407" -> 87407; a range such as "Rp1.000 - Rp2.000" takes its lowest price. */
export function parseRupiah(text: string | null): number | null {
  const match = text?.match(/Rp\s?([\d.]+)/);
  const value = match ? Number(match[1].replace(/\./g, "")) : NaN;
  return Number.isFinite(value) && value > 0 ? value : null;
}

/** The signed query on the dashboard's image links expires; the file itself is public without it. */
function imageUrl(url: string | null): string | null {
  if (!url?.startsWith("https://")) return null;
  return url.split("?")[0];
}

function category(title: string, tab: string | null, names: Record<string, string> = CATEGORY_NAMES): string | null {
  const fromTab = tab ? names[tab.trim().toLowerCase()] : undefined;
  const fromTitle = classifyTitle(title);
  if (!fromTab || !CATEGORY_TOPS.includes(fromTab)) return fromTitle;
  // The tab is TikTok's own answer; the title only adds the sub-category when both agree.
  return fromTitle && topCategory(fromTitle) === fromTab ? fromTitle : fromTab;
}

/** One row per product, carrying its standing in every tab and category where the dashboard listed it. */
export function parseMcn(items: McnItem[], ctx: ImportContext): { rows: ResearchRow[]; skipped: number } {
  const byId = new Map<string, { item: McnItem; lists: McnLists; tab: string | null }>();
  let skipped = 0;
  for (const item of items) {
    if (!/^1\d{18}$/.test(item?.id ?? "") || !item.title?.trim() || !MCN_TABS.some((tab) => tab.key === item.list)) {
      skipped += 1;
      continue;
    }
    const entry = byId.get(item.id) ?? { item, lists: {}, tab: null };
    const ranking = (entry.lists[item.list] ??= { value: item.sales, ranks: {} });
    const name = item.category ?? "All";
    if (item.rank !== null) ranking.ranks[categoryKey(name, item.sub)] ??= item.rank;
    if (name !== "All") entry.tab ??= name;
    byId.set(item.id, entry);
  }

  const now = ctx.now ?? new Date();
  const rows: ResearchRow[] = [];
  for (const [id, entry] of byId) {
    const { item, lists } = entry;
    const title = item.title.trim();
    const price = parseRupiah(item.price);
    // Bestsellers often advertise a bait price under Rp1.000, which is still a real product on the dashboard.
    // Titles that say it is not for sale, free gifts and the 999999 placeholder are dropped as before.
    if (isJunkListing(title, price !== null && price < 1000 ? null : price)) {
      skipped += 1;
      continue;
    }
    const monthly = parseCount(lists.bestsellers?.value ?? null);
    const weekly = parseCount(lists.trending?.value ?? null);
    const sold = monthly ?? weekly;
    const perMonth = monthly ?? (weekly === null ? null : Math.round((weekly * 30) / 7));
    // How much faster this week sells than the month as a whole. Needs both lists.
    const growth = monthly && weekly !== null ? Math.round((((weekly * 30) / 7 - monthly) / monthly) * 100) : null;
    const rate = Number(item.rate);
    const row = rescore(
      {
        platform: "tiktok",
        external_id: id,
        title,
        category: category(title, entry.tab),
        image_url: imageUrl(item.image),
        product_url: `https://shop-id.tokopedia.com/pdp/${id}`,
        shop_id: item.shopId,
        shop_name: item.shop,
        location: null,
        price_idr: price,
        original_price_idr: null,
        rating: null,
        review_count: null,
        period: monthly !== null ? "last30Day" : weekly !== null ? "last7Day" : null,
        sold_period: sold,
        sold_month_est: perMonth,
        revenue_month_est_idr: price === null || perMonth === null ? null : Math.round(price * perMonth),
        growth_percent: growth,
        commission_percent: Number.isFinite(rate) && rate > 0 ? rate / 100 : null,
        launch_date: null,
        source: MCN_SOURCE,
        raw: { lists },
        last_scraped_at: now.toISOString(),
      },
      { units: sold, revenue: null, avg: null },
      ctx,
    );
    rows.push(row);
  }
  return { rows, skipped };
}

/** One line of Shopee's leaderboard: the table's own data plus the figures as the cells word them. */
export type ShopeeItem = {
  id: string;
  shopId: string;
  title: string;
  image: string | null; // Shopee's file key, not a URL
  price: string | null; // rupiah times 100.000: "1597500000" = Rp15.975
  sold: string | null; // exact count behind the tab's column
  value: string | null; // that column as shown: "8,9RB"
  rate: string | null; // "Komisi hingga" as shown: "0,5%"
  shop: string | null;
  rating: number | null;
  reviews: number | null;
  list: "naik" | "terlaris";
  channel?: ShopeeChannel; // the "Platform" chip the line was read under
  rank: number | null;
  category: string; // the category chip, "Semua" for the overall list
};

/** Shopee's category chips, in our own category names. Chips without a counterpart are decided by the title. */
const SHOPEE_CATEGORY_NAMES: Record<string, string> = {
  "perlengkapan rumah": "Perlengkapan Rumah",
  "ibu & bayi": "Bayi & Ibu Hamil",
  "pakaian pria": "Pakaian & Dalaman Pria",
  "pakaian wanita": "Pakaian & Dalaman Wanita",
  "sepatu pria": "Sepatu",
  "sepatu wanita": "Sepatu",
  "tas pria": "Tas & Koper",
  "tas wanita": "Tas & Koper",
  "perawatan & kecantikan": "Kecantikan & Perawatan Pribadi",
  "aksesoris fashion": "Aksesoris Fashion",
  "jam tangan": "Aksesoris Fashion",
  "handphone & aksesoris": "Ponsel & Elektronik",
  "fashion muslim": "Fashion Muslim",
  "hewan peliharaan": "Perlengkapan Hewan Peliharaan",
  kesehatan: "Kesehatan",
  "olahraga & outdoor": "Olahraga & Outdoor",
  mobil: "Otomotif & Motor",
  motor: "Otomotif & Motor",
  "hobi & koleksi": "Mainan & Hobi",
  buku: "Buku, Majalah & Audio",
  "komputer & aksesoris": "Komputer & Peralatan Kantor",
  "fashion bayi & anak": "Fashion Anak",
  "makanan & minuman": "Makanan & Minuman",
};

export function parseShopee(items: ShopeeItem[], ctx: ImportContext): { rows: ResearchRow[]; skipped: number } {
  const byId = new Map<string, { item: ShopeeItem; lists: McnLists; sold: Partial<Record<McnListKey, number>>; tab: string | null }>();
  let skipped = 0;
  for (const item of items) {
    const channel = item?.channel ?? "";
    if (!/^\d{5,20}$/.test(item?.id ?? "") || !/^\d{3,20}$/.test(item.shopId ?? "") || !item.title?.trim() || !SHOPEE_TABS.some((tab) => tab.key === item.list) || !SHOPEE_CHANNELS.some((c) => c.key === channel)) {
      skipped += 1;
      continue;
    }
    const entry = byId.get(item.id) ?? { item, lists: {}, sold: {}, tab: null };
    const key = listKey(item.list, channel);
    const ranking = (entry.lists[key] ??= { value: item.value, ranks: {} });
    if (item.rank !== null) ranking.ranks[item.category] ??= item.rank;
    const sold = item.sold === null ? NaN : Number(item.sold);
    if (Number.isFinite(sold)) entry.sold[key] ??= sold;
    if (item.category !== "Semua") entry.tab ??= item.category;
    byId.set(item.id, entry);
  }

  const now = ctx.now ?? new Date();
  const rows: ResearchRow[] = [];
  for (const [id, entry] of byId) {
    const { item, lists } = entry;
    const title = item.title.trim();
    const amount = Math.round(Number(item.price) / 100_000);
    const price = Number.isFinite(amount) && amount > 0 ? amount : null;
    if (isJunkListing(title, price !== null && price < 1000 ? null : price)) {
      skipped += 1;
      continue;
    }
    // "Terlaris" across all platforms counts the units of the last 30 days; under one platform it is only that
    // platform's share. "Trending" is how much sales went up, which is not a total.
    const monthly = entry.sold.terlaris ?? null;
    const rate = Number(item.rate?.replace("%", "").replace(",", "."));
    const row = rescore(
      {
        platform: "shopee",
        external_id: id,
        title,
        category: category(title, entry.tab, SHOPEE_CATEGORY_NAMES),
        image_url: /^[\w-]+$/.test(item.image ?? "") ? `https://down-id.img.susercontent.com/file/${item.image}` : null,
        product_url: `https://shopee.co.id/product/${item.shopId}/${id}`,
        shop_id: item.shopId,
        shop_name: item.shop,
        location: null,
        price_idr: price,
        original_price_idr: null,
        rating: item.rating ? Math.round(item.rating * 100) / 100 : null,
        review_count: item.reviews,
        period: monthly !== null ? "last30Day" : "last7Day",
        sold_period: monthly,
        sold_month_est: monthly,
        revenue_month_est_idr: price === null || monthly === null ? null : price * monthly,
        growth_percent: null,
        commission_percent: Number.isFinite(rate) && rate > 0 ? rate : null,
        launch_date: null,
        source: SHOPEE_SOURCE,
        raw: { lists },
        last_scraped_at: now.toISOString(),
      },
      { units: monthly, revenue: null, avg: null },
      ctx,
    );
    rows.push(row);
  }
  return { rows, skipped };
}
