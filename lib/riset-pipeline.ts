/**
 * Riset Produk, daily scrape pipeline (server only).
 *
 *   Vercel Cron -> /api/cron/riset -> starts Apify runs (with a webhook each)
 *   Apify run finishes -> /api/riset/webhook -> normalise rows -> research_ingest()
 *
 * The database is reached only through SECURITY DEFINER functions guarded by CRON_SECRET (no service_role key here).
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Campaign, Platform } from "@/lib/research";

export const ACTORS: Record<Platform, { id: string; maxChargeUsd: number }> = {
  tiktok: { id: "herus13~tiktok-shop-scraper", maxChargeUsd: 0.35 },
  // This actor refuses runs capped below $0.25. The cap is a ceiling: 20 items cost about $0.10.
  shopee: { id: "gio21~shopee-scraper", maxChargeUsd: 0.25 },
};

/** Used until the admins save niches of their own (Riset > Niche). */
export const DEFAULT_KEYWORDS = ["jas hujan", "rak organizer", "botol minum", "lampu tidur", "tas selempang", "serum wajah"];

export const secret = () => process.env.CRON_SECRET ?? "";

/** Key the webhook URL carries, derived from the secret so the raw secret never travels in a URL. */
export const webhookKey = () => createHash("sha256").update(`riset-webhook:${secret()}`).digest("hex");

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function db() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase env is missing");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export type JobInfo = { keywords: string[]; campaigns: Campaign[] };

export async function jobInfo(): Promise<JobInfo> {
  const { data, error } = await db().rpc("research_job_info", { p_secret: secret() });
  if (error) throw new Error(`research_job_info: ${error.message}`);
  const info = data as Partial<JobInfo> | null;
  return { keywords: info?.keywords ?? [], campaigns: info?.campaigns ?? [] };
}

export async function logRun(source: string, platform: string, note: string) {
  await db().rpc("research_log", { p_secret: secret(), p_source: source, p_platform: platform, p_note: note });
}

/** `count` keywords starting at a day-based offset, so every keyword gets its turn. Shopee uses a shifted offset. */
export function pickKeywords(pool: string[], count: number, day: number, shift = 0): string[] {
  const list = [...new Set(pool)];
  if (list.length === 0 || count <= 0) return [];
  const n = Math.min(count, list.length);
  const start = (day * n + shift) % list.length;
  return Array.from({ length: n }, (_, i) => list[(start + i) % list.length]);
}

export function actorInput(platform: Platform, keyword: string) {
  return platform === "tiktok"
    ? { search_terms: [keyword], region: "ID", max_results: 30 }
    : { keywords: [keyword], country: "ID", maxItems: 20 };
}

export async function startRun(platform: Platform, keyword: string, origin: string): Promise<{ runId: string }> {
  const { id, maxChargeUsd } = ACTORS[platform];
  const hook = `${origin}/api/riset/webhook?key=${webhookKey()}&p=${platform}&kw=${encodeURIComponent(keyword)}`;
  const webhooks = Buffer.from(JSON.stringify([{ eventTypes: ["ACTOR.RUN.SUCCEEDED", "ACTOR.RUN.FAILED", "ACTOR.RUN.TIMED_OUT", "ACTOR.RUN.ABORTED"], requestUrl: hook }])).toString("base64");
  const url = `https://api.apify.com/v2/acts/${id}/runs?maxTotalChargeUsd=${maxChargeUsd}&timeout=600&webhooks=${encodeURIComponent(webhooks)}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.APIFY_TOKEN ?? ""}`, "Content-Type": "application/json" },
    body: JSON.stringify(actorInput(platform, keyword)),
  });
  const body = (await response.json().catch(() => null)) as { data?: { id?: string }; error?: { message?: string } } | null;
  if (!response.ok || !body?.data?.id) throw new Error(body?.error?.message ?? `Apify HTTP ${response.status}`);
  return { runId: body.data.id };
}

export async function fetchDataset(datasetId: string): Promise<unknown[]> {
  const response = await fetch(`https://api.apify.com/v2/datasets/${encodeURIComponent(datasetId)}/items?format=json&clean=true&limit=500`, {
    headers: { Authorization: `Bearer ${process.env.APIFY_TOKEN ?? ""}` },
  });
  if (!response.ok) throw new Error(`Apify dataset HTTP ${response.status}`);
  const items = await response.json();
  return Array.isArray(items) ? items : [];
}
