import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSupabase } from "@/lib/supabase-server";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import {
  INSTAGRAM_PROFILE_ACTOR,
  POSTS_PER_PROFILE,
  STATS_BATCH,
  STATS_REFRESH_DAYS,
  TIKTOK_PROFILE_ACTOR,
  handlesByProfile,
  instagramFigures,
  tiktokFigures,
  type CreatorStat,
  type LinkRow,
  type StatPlatform,
} from "@/lib/creator-stats";

export const maxDuration = 120;

const bodySchema = z.object({ profile_ids: z.array(z.string().uuid()).min(1).max(STATS_BATCH) });
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

async function runActor(actor: string, input: unknown): Promise<unknown[]> {
  const response = await fetch(`https://api.apify.com/v2/acts/${actor}/run-sync-get-dataset-items?maxTotalChargeUsd=0.1&timeout=100`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.APIFY_TOKEN ?? ""}`, "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(110_000),
  });
  if (!response.ok) throw new Error(`Apify HTTP ${response.status}`);
  const items = await response.json();
  return Array.isArray(items) ? items : [];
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
  if (!rateLimit(`creator-stats:${clientIp(request)}`, 30, 60_000)) return fail("Terlalu cepat. Tunggu sebentar lalu coba lagi.", 429);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Pilih kreator dulu.", 400);
  const ids = parsed.data.profile_ids;

  // The accounts come from the creators' own profile links, never from the browser.
  const [links, known] = await Promise.all([
    supabase.from("profile_links").select("profile_id,url,block_type,content").in("profile_id", ids).order("sort_order"),
    supabase.from("creator_stats").select("profile_id,platform,handle,fetched_at").in("profile_id", ids),
  ]);
  if (links.error || known.error) return fail("Gagal membaca data kreator.", 500);
  const handles = handlesByProfile((links.data ?? []) as LinkRow[]);
  const recent = (profileId: string, platform: StatPlatform, handle: string) =>
    (known.data ?? []).some((row) => row.profile_id === profileId && row.platform === platform && row.handle === handle && Date.now() - new Date(row.fetched_at).getTime() < STATS_REFRESH_DAYS * 86_400_000);
  const wanted = (platform: StatPlatform) =>
    ids.flatMap((profileId) => {
      const handle = handles.get(profileId)?.[platform];
      return handle && !recent(profileId, platform, handle) ? [{ profileId, handle }] : [];
    });

  const failed: string[] = [];
  const rows: CreatorStat[] = [];
  const collect = async (platform: StatPlatform) => {
    const targets = wanted(platform);
    if (targets.length === 0) return;
    const names = [...new Set(targets.map((target) => target.handle))];
    try {
      const items =
        platform === "tiktok"
          ? await runActor(TIKTOK_PROFILE_ACTOR, { usernames: names, maxPostsPerProfile: POSTS_PER_PROFILE, excludePinnedPosts: true, maxItems: names.length * POSTS_PER_PROFILE })
          : await runActor(INSTAGRAM_PROFILE_ACTOR, { usernames: names });
      const figures = platform === "tiktok" ? tiktokFigures : instagramFigures;
      const fetched_at = new Date().toISOString();
      for (const target of targets) rows.push({ profile_id: target.profileId, platform, handle: target.handle, ...figures(items, target.handle), fetched_at });
    } catch (error) {
      console.error("[creator-stats]", platform, error);
      failed.push(platform === "tiktok" ? "TikTok" : "Instagram");
    }
  };
  await Promise.all([collect("tiktok"), collect("instagram")]);

  if (rows.length) {
    const { error } = await supabase.from("creator_stats").upsert(rows);
    if (error) {
      console.error("[creator-stats] save", error.message);
      return fail("Statistik terambil, tapi gagal disimpan.", 500);
    }
  }
  return NextResponse.json({ rows, failed });
}
