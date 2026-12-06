import { NextResponse, type NextRequest } from "next/server";
import type { Platform } from "@/lib/research";
import { DEFAULT_KEYWORDS, jobInfo, logRun, pickKeywords, safeEqual, secret, startRun } from "@/lib/riset-pipeline";

// Daily job (vercel.json). Starts the Apify runs and returns; each run reports back to /api/riset/webhook.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const count = (name: string, fallback: number) => {
  const n = Number(process.env[name]);
  return Number.isInteger(n) && n >= 0 ? n : fallback;
};

export async function GET(request: NextRequest) {
  const expected = secret();
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!expected || !safeEqual(given, expected)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const params = request.nextUrl.searchParams;
  const only = params.get("only"); // tiktok | shopee, for manual tests
  const manual = params.get("keyword")?.trim().toLowerCase();
  const dry = params.get("dry") === "1";
  const origin = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : request.nextUrl.origin;

  const info = await jobInfo();
  const pool = info.keywords.length ? info.keywords : DEFAULT_KEYWORDS;
  const day = Math.floor(Date.now() / 86_400_000);
  const plan: { platform: Platform; keyword: string }[] = [];
  for (const platform of ["tiktok", "shopee"] as const) {
    if (only && only !== platform) continue;
    const keywords = manual ? [manual] : pickKeywords(pool, count(platform === "tiktok" ? "RISET_TIKTOK_KEYWORDS" : "RISET_SHOPEE_KEYWORDS", platform === "tiktok" ? 3 : 1), day, platform === "shopee" ? 1 : 0);
    for (const keyword of keywords) plan.push({ platform, keyword });
  }
  if (dry) return NextResponse.json({ dry: true, plan });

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
  return NextResponse.json({ started });
}
