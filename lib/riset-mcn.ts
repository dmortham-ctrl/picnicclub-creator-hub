/**
 * Riset Produk: turns the product rankings of TikTok Shop Partner Center (the MCN's own dashboard) into rows for
 * public.research_products. The rows are collected by scripts/tiktok-mcn-collect.js on the ranking page and handed
 * to /superadmin/riset/impor-mcn, so no paid scraper is involved.
 */

import { CATEGORY_TOPS, classifyTitle } from "@/lib/categories";
import { isJunkListing, rescore, topCategory, type ImportContext, type ResearchRow } from "@/lib/research";

export const MCN_SOURCE = "tiktok-partner-center";

/** The three ranking tabs of the dashboard, under the dashboard's own names. */
export type McnList = "bestsellers" | "toprated" | "trending";
export const MCN_TABS: { key: McnList; label: string; icon: string; metric: string }[] = [
  { key: "bestsellers", label: "Bestsellers", icon: "🔥", metric: "Terjual per bulan" },
  { key: "toprated", label: "Top-rated", icon: "👍", metric: "Ulasan positif" },
  { key: "trending", label: "Trending", icon: "📈", metric: "Terjual 7 hari" },
];

/** The dashboard's category row, in its order and wording. */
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

/** A product's standing in one tab: the figure the dashboard shows, and its rank in each category it appears in. */
export type McnRanking = { value: string | null; ranks: Record<string, number> };
export type McnLists = Partial<Record<McnList, McnRanking>>;

export const rankOf = (product: { lists?: McnLists | null }, list: McnList, category: string): number | undefined => product.lists?.[list]?.ranks[category];

/**
 * A ranking is a snapshot: once the dashboard has delivered, only the newest delivery is shown (plus anything the
 * admin saved, without its old rank). Rows from the earlier scrapers stay in the database, hidden.
 */
export function currentSnapshot<T extends { id: string; source: string; last_scraped_at: string; lists?: McnLists | null }>(rows: T[], saved: Set<string>): T[] {
  let latest = "";
  for (const row of rows) if (row.source === MCN_SOURCE && row.last_scraped_at > latest) latest = row.last_scraped_at;
  if (!latest) return rows;
  return rows
    .filter((row) => row.source === MCN_SOURCE && (row.last_scraped_at === latest || saved.has(row.id)))
    .map((row) => (row.last_scraped_at === latest ? row : { ...row, lists: null }));
}

/** One line of a ranking table, as the dashboard writes it. */
export type McnItem = {
  id: string;
  title: string;
  image: string | null;
  price: string | null; // "Rp87.407"
  sales: string | null; // the tab's figure: "102.3K" sold, or "92.5%" positive on Top-rated
  list: McnList;
  rank: number | null;
  rate: string | null; // hundredths of a percent: "800" = 8%
  shop: string | null;
  shopId: string | null;
  category: string | null; // the ranking's category tab, "All" for the overall list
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

function category(title: string, tab: string | null): string | null {
  const fromTab = tab ? CATEGORY_NAMES[tab.trim().toLowerCase()] : undefined;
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
    if (item.rank !== null) ranking.ranks[name] ??= item.rank;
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
