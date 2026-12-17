import { NextResponse, type NextRequest } from "next/server";
import type { Platform } from "@/lib/research";
import { APIFY_ENABLED } from "@/lib/features";
import { jobInfo, logRun, refreshTrends, safeEqual, secret, startRun, trendsDue } from "@/lib/riset-pipeline";
import { ROTATION_START_DAY, dailyPool, pickKeywords } from "@/lib/riset-keywords";

// Daily job (vercel.json). Starts the product scrapes (each reports back to /api/riset/webhook), then refreshes the trend
// lists when they are due.
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const count = (name: string, fallback: number) => {
  const n = Number(process.env[name]);
  return Number.isInteger(n) && n >= 0 ? n : fallback;
};

export async function GET(request: NextRequest) {
  const expected = secret();
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!expected || !safeEqual(given, expected)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  if (!APIFY_ENABLED) return NextResponse.json({ skipped: "apify dimatikan" });

  const params = request.nextUrl.searchParams;
  const only = params.get("only"); // tiktok | shopee | tren, for manual tests
  const manual = params.get("keyword")?.trim().toLowerCase();
  const dry = params.get("dry") === "1";
  const origin = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : request.nextUrl.origin;

  const info = await jobInfo();
  const pool = dailyPool(info.keywords);
  const run = Math.floor(Date.now() / 86_400_000) - ROTATION_START_DAY;
  const plan: { platform: Platform; keyword: string }[] = [];
  for (const platform of ["tiktok", "shopee"] as const) {
    if (only && only !== platform) continue;
    // One search per platform per day keeps the cost at about US$0.16. Shopee starts halfway, so the two differ.
    const perDay = count(platform === "tiktok" ? "RISET_TIKTOK_KEYWORDS" : "RISET_SHOPEE_KEYWORDS", 1);
    const keywords = manual ? [manual] : pickKeywords(pool, perDay, run, platform === "shopee" ? Math.floor(pool.length / 2) : 0);
    for (const keyword of keywords) plan.push({ platform, keyword });
  }
  const wantTrends = !only || only === "tren";
  if (dry) {
    const trends = wantTrends ? (await trendsDue()).map(({ kind, segment }) => `${kind}/${segment.key}`) : [];
    return NextResponse.json({ dry: true, plan, trends });
  }

  const started: { platform: Platform; keyword: string; runId?: string; error?: string }[] = [];
  for (const item of plan) {
    try {
      const { runId } = await startRun(item.platform, item.keyword, origin);
      started.push({ ...item, runId });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      started.push({ ...item, error: message });
      await logRun(`apify/${item.platform}`, item.platform, `Gagal memulai "${item.keyword}": ${message}`).catch(() => undefined);
    }
  }
  // A trend failure must not hide what happened to the product scrapes.
  const trends = wantTrends ? await refreshTrends().catch((error) => ({ saved: 0, failed: [error instanceof Error ? error.message : String(error)] })) : null;
  return NextResponse.json({ started, trends });
}
