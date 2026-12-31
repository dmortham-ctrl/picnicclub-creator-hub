/**
 * Daily record of API products (server only). Something calls /api/cron/tiktok-produk every few minutes; each call
 * fetches a few pages and stops, until every category of the day is done.
 */
import { isJunkListing } from "@/lib/research";
import { db, secret } from "@/lib/riset-pipeline";
import { MARKET_TOP } from "@/lib/riset-market";
import { API_CATEGORIES } from "@/lib/tiktok-creator-categories";
import { searchPage } from "@/lib/tiktok-creator-products";
import { fetchToken, seal, ShopApiError, unseal, type AppKeys } from "@/lib/tiktok-shop";

const BUDGET_MS = 40_000;
const PAUSE_MS = 3_000;
const MAX_PAGES = 7;
const MAX_ERRORS = 10;

export type JobRow = { category: string; next_page: string; pages: number; fetched: number; errors: number; done: boolean };
type Claim = { day: string; jobs: JobRow[]; connection: { tokens: string; access_expires_at: string } | null };

/** The next category still to fetch today, with where it stopped. */
export function nextJob(jobs: JobRow[]) {
  for (const category of API_CATEGORIES) {
    const job = jobs.find((row) => row.category === category.name);
    if (!job?.done && (job?.errors ?? 0) < MAX_ERRORS) return { category, job };
  }
  return null;
}

async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db().rpc(name, { p_secret: secret(), ...args });
  if (error) throw new Error(`${name}: ${error.message}`);
  return data as T;
}

async function accessToken(config: AppKeys, connection: NonNullable<Claim["connection"]>) {
  const tokens = JSON.parse(unseal(connection.tokens, config.appSecret)) as { access: string; refresh: string };
  if (Date.parse(connection.access_expires_at) - Date.now() > 3_600_000) return tokens.access;
  const fresh = await fetchToken(config, { refreshToken: tokens.refresh });
  await rpc("tiktok_api_save_tokens", {
    p_tokens: seal(JSON.stringify({ access: fresh.access_token, refresh: fresh.refresh_token }), config.appSecret),
    p_access_expires_at: new Date(fresh.access_token_expire_in * 1000).toISOString(),
    p_refresh_expires_at: new Date(fresh.refresh_token_expire_in * 1000).toISOString(),
  });
  return fresh.access_token;
}

export async function collect(config: AppKeys) {
  const claim = await rpc<Claim | null>("tiktok_api_claim", {});
  if (!claim) return { status: "sedang berjalan", pages: 0 };
  const started = Date.now();
  const jobs = claim.jobs.map((row) => ({ ...row }));
  let pages = 0;
  let status = "selesai untuk hari ini";
  let failed: string | null = null;
  try {
    if (!claim.connection) throw new Error("Akun kreator belum disambungkan.");
    let next = nextJob(jobs);
    const token = next ? await accessToken(config, claim.connection) : "";
    while (next) {
      if (Date.now() - started > BUDGET_MS) {
        status = "lanjut di panggilan berikutnya";
        break;
      }
      const { category, job } = next;
      failed = category.name;
      const data = await searchPage(config, token, category.id, job?.next_page ?? "");
      failed = null;
      const products = data.products
        .filter((product) => !isJunkListing(product.title, product.price === null ? null : Number(product.price)))
        .map(({ id, title, shop, price, commission, earning, link, image, sold }) => ({ id, title, shop, price, commission, earning, link, image, sold }));
      const row: JobRow = { category: category.name, next_page: data.next, pages: (job?.pages ?? 0) + 1, fetched: (job?.fetched ?? 0) + products.length, errors: job?.errors ?? 0, done: false };
      row.done = !data.next || row.fetched >= MARKET_TOP || row.pages >= MAX_PAGES;
      await rpc("tiktok_api_save_page", { p_day: claim.day, p_category: category.name, p_products: products, p_next: row.next_page, p_fetched: row.fetched, p_done: row.done });
      const at = jobs.findIndex((item) => item.category === category.name);
      if (at < 0) jobs.push(row);
      else jobs[at] = row;
      pages += 1;
      next = nextJob(jobs);
      if (next) await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
    }
  } catch (error) {
    // A rate limit is expected: stop, and the next call carries on from the same page.
    const limited = error instanceof ShopApiError && (error.code === 36009002 || error.code === 429);
    if (limited) failed = null;
    status = limited ? "dibatasi TikTok, lanjut nanti" : error instanceof Error ? error.message : String(error);
  }
  await rpc("tiktok_api_release", { p_note: `${pages} halaman, ${status}`, p_day: claim.day, p_failed: failed });
  return { status, pages };
}
