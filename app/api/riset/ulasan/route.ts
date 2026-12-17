import { NextResponse } from "next/server";
import { z } from "zod";
import { google } from "@ai-sdk/google";
import { generateObject } from "ai";
import { getServerSupabase } from "@/lib/supabase-server";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { APIFY_ENABLED } from "@/lib/features";
import {
  REVIEW_ACTOR,
  REVIEW_DAILY_LIMIT,
  REVIEW_PASSES,
  REVIEW_REFRESH_AFTER_DAYS,
  SUMMARY_SYSTEM,
  normalizeReviews,
  reviewStats,
  summaryPrompt,
  summarySchema,
  type Review,
  type ReviewRow,
  type ReviewSummary,
} from "@/lib/riset-ulasan";

// Three scraper runs in parallel (usually under 40 seconds) plus one AI summary.
export const maxDuration = 120;

const MODEL = "gemini-flash-lite-latest";
const bodySchema = z.object({ product_id: z.string().uuid(), refresh: z.boolean().default(false) });
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

async function runPass(tiktokId: string, pass: (typeof REVIEW_PASSES)[number]): Promise<unknown[]> {
  const response = await fetch(`https://api.apify.com/v2/acts/${REVIEW_ACTOR}/run-sync-get-dataset-items?maxTotalChargeUsd=0.05&timeout=80`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.APIFY_TOKEN ?? ""}`, "Content-Type": "application/json" },
    body: JSON.stringify({ region: "ID", product_ids: [tiktokId], include_personal_information: false, ...pass }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!response.ok) throw new Error(`Apify HTTP ${response.status}`);
  const items = await response.json();
  return Array.isArray(items) ? items : [];
}

async function summarize(title: string, reviews: Review[]): Promise<ReviewSummary | null> {
  try {
    const { object } = await generateObject({ model: google(MODEL), schema: summarySchema, temperature: 0.3, maxRetries: 3, system: SUMMARY_SYSTEM, prompt: summaryPrompt(title, reviews) });
    return object;
  } catch (error) {
    console.error("[riset/ulasan] summary", error);
    return null;
  }
}

export async function POST(request: Request) {
  const supabase = await getServerSupabase();
  if (!supabase) return fail("Server belum siap.", 503);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("Silakan login dulu.", 401);
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) return fail("Hanya untuk admin.", 403);
  if (!rateLimit(`riset-ulasan:${clientIp(request)}`, 5, 60_000)) return fail("Terlalu cepat. Tunggu sebentar lalu coba lagi.", 429);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Pilih produk dulu.", 400);
  const { product_id, refresh } = parsed.data;

  const { data: product } = await supabase.from("research_products").select("id,title,platform,external_id").eq("id", product_id).maybeSingle();
  if (!product) return fail("Produk tidak ditemukan.", 404);
  if (product.platform !== "tiktok" || !/^1\d{18}$/.test(product.external_id)) return fail("Ulasan belum tersedia untuk produk ini.", 400);

  const { data: cached } = await supabase.from("research_reviews").select("product_id,reviews,summary,stats,fetched_at").eq("product_id", product_id).maybeSingle();
  const known = cached as ReviewRow | null;
  const fresh = known && Date.now() - new Date(known.fetched_at).getTime() < REVIEW_REFRESH_AFTER_DAYS * 86_400_000;
  if (known && (!refresh || fresh)) {
    // Reviews are already paid for: only a summary that failed last time is redone.
    if (known.summary) return NextResponse.json(known);
    const summary = await summarize(product.title, known.reviews);
    if (!summary) return fail("AI sedang sibuk. Coba lagi sebentar.", 502);
    await supabase.from("research_reviews").update({ summary }).eq("product_id", product_id);
    return NextResponse.json({ ...known, summary });
  }

  if (!APIFY_ENABLED) return fail("Pengambilan ulasan sedang dimatikan.", 403);

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const { count } = await supabase.from("research_reviews").select("product_id", { count: "exact", head: true }).gte("fetched_at", today.toISOString());
  if ((count ?? 0) >= REVIEW_DAILY_LIMIT) return fail(`Batas ${REVIEW_DAILY_LIMIT} produk per hari sudah tercapai. Coba lagi besok.`, 429);

  const results = await Promise.allSettled(REVIEW_PASSES.map((pass) => runPass(product.external_id, pass)));
  const items = results.flatMap((result) => (result.status === "fulfilled" ? result.value : []));
  for (const result of results) if (result.status === "rejected") console.error("[riset/ulasan] scrape", result.reason);
  if (results.every((result) => result.status === "rejected")) return fail("Gagal mengambil ulasan. Coba lagi sebentar.", 502);
  const reviews = normalizeReviews(items);
  if (reviews.length === 0) return fail("Belum ada ulasan tertulis untuk produk ini.", 404);

  const row: ReviewRow = { product_id, reviews, summary: await summarize(product.title, reviews), stats: reviewStats(items), fetched_at: new Date().toISOString() };
  const { error } = await supabase.from("research_reviews").upsert(row);
  if (error) {
    console.error("[riset/ulasan] save", error.message);
    return fail("Ulasan terambil, tapi gagal disimpan. Coba lagi.", 500);
  }
  return NextResponse.json(row);
}
