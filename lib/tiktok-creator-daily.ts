/**
 * Daily record of API products and bestseller rankings (server only). The database calls /api/cron/tiktok-produk every
 * few minutes; each call does a few steps and stops, until the day is done: first the products, then the rankings, then
 * the best selling videos and creators.
 */
import { isJunkListing } from "@/lib/research";
import { db, secret } from "@/lib/riset-pipeline";
import { MARKET_TOP } from "@/lib/riset-market";
import { fetchBestsellers, fetchTop, SLOTS, withAffiliateDetails, withCategories, type Slot } from "@/lib/tiktok-bestsellers";
import { API_CATEGORIES, RANKED_CATEGORIES } from "@/lib/tiktok-creator-categories";
import { searchPage } from "@/lib/tiktok-creator-products";
import { TOP_KINDS, TOP_SLOTS, type TopCreator, type TopKind, type TopSlot, type TopVideo } from "@/lib/tiktok-top-lists";
import { withAvatars } from "@/lib/tiktok-avatars";
import { fetchToken, seal, ShopApiError, unseal, type AppKeys } from "@/lib/tiktok-shop";

const BUDGET_MS = 40_000;
const PAUSE_MS = 3_000;
const MAX_PAGES = 7;
const MAX_ERRORS = 10;
// TikTok needs some hours to close a day; earlier rankings would end a day sooner.
const RANKINGS_FROM_HOUR = 10;

export type JobRow = { category: string; next_page: string; pages: number; fetched: number; errors: number; done: boolean };
export type ListRow = { slot: string; category: string; saved_on: string };
export type TopRow = { kind: string; slot: string; saved_on: string };
type Connection = { tokens: string; access_expires_at: string };
type Claim = { day: string; hour: number; jobs: JobRow[]; lists: ListRow[]; tops?: TopRow[]; connection: Connection | null; shop: (Connection & { cipher: string }) | null };

/** The next category still to fetch today, with where it stopped. */
export function nextJob(jobs: JobRow[]) {
  for (const category of API_CATEGORIES) {
    const job = jobs.find((row) => row.category === category.name);
    if (!job?.done && (job?.errors ?? 0) < MAX_ERRORS) return { category, job };
  }
  return null;
}

const listKey = (slot: string, category: string) => `${slot}:${category}`;

/** The next ranking not saved yet today. Failures are counted in the job rows, under the list's key. */
export function nextList(lists: ListRow[], jobs: JobRow[], day: string) {
  for (const slot of SLOTS) {
    for (const category of RANKED_CATEGORIES) {
      if (lists.some((row) => row.slot === slot && row.category === category.name && row.saved_on === day)) continue;
      if ((jobs.find((row) => row.category === listKey(slot, category.name))?.errors ?? 0) >= MAX_ERRORS) continue;
      return { slot: slot as Slot, category };
    }
  }
  return null;
}

const topKey = (kind: string, slot: string) => `top:${kind}:${slot}`;

/** The next list of videos or creators not saved yet today. */
export function nextTop(tops: TopRow[], jobs: JobRow[], day: string): { kind: TopKind; slot: TopSlot } | null {
  for (const kind of TOP_KINDS) {
    for (const slot of TOP_SLOTS) {
      if (tops.some((row) => row.kind === kind && row.slot === slot && row.saved_on === day)) continue;
      if ((jobs.find((row) => row.category === topKey(kind, slot))?.errors ?? 0) >= MAX_ERRORS) continue;
      return { kind, slot };
    }
  }
  return null;
}

async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db().rpc(name, { p_secret: secret(), ...args });
  if (error) throw new Error(`${name}: ${error.message}`);
  return data as T;
}

async function accessToken(config: AppKeys, connection: Connection, saveWith: string) {
  const tokens = JSON.parse(unseal(connection.tokens, config.appSecret)) as { access: string; refresh: string };
  if (Date.parse(connection.access_expires_at) - Date.now() > 3_600_000) return tokens.access;
  const fresh = await fetchToken(config, { refreshToken: tokens.refresh });
  await rpc(saveWith, {
    p_tokens: seal(JSON.stringify({ access: fresh.access_token, refresh: fresh.refresh_token }), config.appSecret),
    p_access_expires_at: new Date(fresh.access_token_expire_in * 1000).toISOString(),
    p_refresh_expires_at: new Date(fresh.refresh_token_expire_in * 1000).toISOString(),
  });
  return fresh.access_token;
}

const isLimited = (error: unknown) => error instanceof ShopApiError && (error.code === 36009002 || error.code === 429);
const pause = () => new Promise((resolve) => setTimeout(resolve, PAUSE_MS));

export async function collect(config: AppKeys) {
  const claim = await rpc<Claim | null>("tiktok_api_claim", {});
  if (!claim) return { status: "sedang berjalan", pages: 0 };
  const started = Date.now();
  const outOfTime = () => Date.now() - started > BUDGET_MS;
  const jobs = claim.jobs.map((row) => ({ ...row }));
  const lists = [...claim.lists];
  const tops = [...(claim.tops ?? [])];
  let pages = 0;
  let status = "selesai untuk hari ini";
  let failed: string | null = null;

  async function saveProducts(token: string, { category, job }: NonNullable<ReturnType<typeof nextJob>>) {
    const data = await searchPage(config, token, category.id, job?.next_page ?? "");
    const products = data.products
      .filter((product) => !isJunkListing(product.title, product.price === null ? null : Number(product.price)))
      .map(({ id, title, shop, price, commission, earning, link, image, sold }) => ({ id, title, shop, price, commission, earning, link, image, sold }));
    const row: JobRow = { category: category.name, next_page: data.next, pages: (job?.pages ?? 0) + 1, fetched: (job?.fetched ?? 0) + products.length, errors: job?.errors ?? 0, done: false };
    row.done = !data.next || row.fetched >= MARKET_TOP || row.pages >= MAX_PAGES;
    await rpc("tiktok_api_save_page", { p_day: claim!.day, p_category: category.name, p_products: products, p_next: row.next_page, p_fetched: row.fetched, p_done: row.done });
    const at = jobs.findIndex((item) => item.category === category.name);
    if (at < 0) jobs.push(row);
    else jobs[at] = row;
  }

  async function saveRanking(shopToken: string, cipher: string, token: string, { slot, category }: NonNullable<ReturnType<typeof nextList>>) {
    const ranking = await fetchBestsellers(config, shopToken, cipher, slot, category.id, claim!.day);
    const rows = await withAffiliateDetails(config, token, ranking.products);
    await rpc("tiktok_api_save_bestsellers", { p_day: claim!.day, p_slot: slot, p_category: category.name, p_until: ranking.until, p_rows: rows });
    lists.push({ slot, category: category.name, saved_on: claim!.day });
  }

  async function saveTop(shopToken: string, cipher: string, token: string, { kind, slot }: NonNullable<ReturnType<typeof nextTop>>) {
    const { until, items: found } = await fetchTop(config, shopToken, cipher, kind, slot, claim!.day);
    const items = kind === "videos" ? await withCategories(config, token, found as TopVideo[]) : await withAvatars(found as TopCreator[]);
    await rpc("tiktok_api_save_top", { p_day: claim!.day, p_kind: kind, p_slot: slot, p_until: until, p_items: items });
    tops.push({ kind, slot, saved_on: claim!.day });
  }

  try {
    if (!claim.connection) throw new Error("Akun kreator belum disambungkan.");
    const nextRanking = () => (claim.shop && claim.hour >= RANKINGS_FROM_HOUR ? nextList(lists, jobs, claim.day) : null);
    // Until the database knows these lists (claim.tops) there is nowhere to save them.
    const nextTopList = () => (claim.shop && claim.tops && claim.hour >= RANKINGS_FROM_HOUR ? nextTop(tops, jobs, claim.day) : null);
    const token = nextJob(jobs) || nextRanking() || nextTopList() ? await accessToken(config, claim.connection, "tiktok_api_save_tokens") : "";
    let shopToken = "";
    for (;;) {
      const product = nextJob(jobs);
      const ranking = product ? null : nextRanking();
      const top = product || ranking ? null : nextTopList();
      if (!product && !ranking && !top) break;
      if (outOfTime()) {
        status = "lanjut di panggilan berikutnya";
        break;
      }
      if (pages) await pause();
      if (product) {
        failed = product.category.name;
        await saveProducts(token, product);
      } else {
        shopToken ||= await accessToken(config, claim.shop!, "tiktok_api_save_shop_tokens");
      }
      if (ranking) {
        failed = listKey(ranking.slot, ranking.category.name);
        await saveRanking(shopToken, claim.shop!.cipher, token, ranking);
      } else if (top) {
        failed = topKey(top.kind, top.slot);
        await saveTop(shopToken, claim.shop!.cipher, token, top);
      }
      failed = null;
      pages += 1;
    }
  } catch (error) {
    // A rate limit is expected: stop, and the next call carries on from the same place.
    if (isLimited(error)) failed = null;
    status = isLimited(error) ? "dibatasi TikTok, lanjut nanti" : error instanceof Error ? error.message : String(error);
  }
  await rpc("tiktok_api_release", { p_note: `${pages} langkah, ${status}`, p_day: claim.day, p_failed: failed });
  return { status, pages };
}
