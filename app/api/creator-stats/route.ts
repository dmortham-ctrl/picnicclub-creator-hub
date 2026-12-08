import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSupabase } from "@/lib/supabase-server";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import {
  HANDLE_PATTERN,
  INSTAGRAM_PROFILE_ACTOR,
  POSTS_PER_SLICE,
  STATS_BATCH,
  STATS_REFRESH_DAYS,
  TIKTOK_PROFILE_ACTOR,
  WINDOW_DAYS,
  handlesByProfile,
  instagramFigures,
  tiktokFigures,
  tiktokQuietFigures,
  tiktokSlices,
  type CreatorStat,
  type Figures,
  type LinkRow,
  type StatPlatform,
} from "@/lib/creator-stats";

// Reading a month of a very active account means paging through hundreds of videos.
export const maxDuration = 300;

const bodySchema = z.union([
  z.object({ profile_ids: z.array(z.string().uuid()).min(1).max(STATS_BATCH) }),
  z.object({ account: z.object({ platform: z.enum(["tiktok", "instagram"]), handle: z.string().regex(HANDLE_PATTERN) }) }),
]);
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

async function runActor(actor: string, input: unknown, maxUsd: number, fields = ""): Promise<unknown[]> {
  const response = await fetch(`https://api.apify.com/v2/acts/${actor}/run-sync-get-dataset-items?maxTotalChargeUsd=${maxUsd}&timeout=270${fields && `&fields=${fields}`}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.APIFY_TOKEN ?? ""}`, "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(280_000),
  });
  if (!response.ok) throw new Error(`Apify HTTP ${response.status}`);
  const items = await response.json();
  return Array.isArray(items) ? items : [];
}

/** The last 30 days of each account. A slice that fails fails the lot: half a month would give misleading figures. */
async function readFigures(platform: StatPlatform, names: string[]): Promise<Map<string, Figures>> {
  const now = new Date();
  if (platform === "instagram") {
    const items = await runActor(INSTAGRAM_PROFILE_ACTOR, { usernames: names }, 0.1);
    return new Map(names.map((name) => [name, instagramFigures(items, name, now)]));
  }
  const videos = (usernames: string[], perProfile: number, range: { until?: string; since?: string }) =>
    runActor(
      TIKTOK_PROFILE_ACTOR,
      { usernames, ...range, maxPostsPerProfile: perProfile, maxItems: usernames.length * perProfile, excludePinnedPosts: true },
      0.1,
      "id,views,likes,comments,shares,uploadedAt,channel",
    );
  const slices = await Promise.all(tiktokSlices(now).map((range) => videos(names, POSTS_PER_SLICE, range)));
  const result = new Map(names.map((name) => [name, tiktokFigures(slices, name)]));
  const quiet = names.filter((name) => result.get(name)!.posts_counted === 0);
  if (quiet.length) {
    const latest = await videos(quiet, 1, {});
    for (const name of quiet) result.set(name, tiktokQuietFigures(latest, name, now));
  }
  return result;
}

const isRecent = (row: { fetched_at: string; window_days: number | null }) =>
  row.window_days === WINDOW_DAYS && Date.now() - new Date(row.fetched_at).getTime() < STATS_REFRESH_DAYS * 86_400_000;

type Supabase = NonNullable<Awaited<ReturnType<typeof getServerSupabase>>>;

/** One account typed by the admin. A recent result is reused; an account that could not be read is not kept. */
async function checkAccount(supabase: Supabase, platform: StatPlatform, handle: string) {
  const known = await supabase.from("account_checks").select("platform,handle,followers,median_views,engagement_percent,posts_counted,note,fetched_at,window_days").eq("platform", platform).eq("handle", handle).maybeSingle();
  if (known.error) return fail("Gagal membaca data.", 500);
  if (known.data && isRecent(known.data)) return NextResponse.json({ check: known.data, cached: true });
  let figures: Figures;
  try {
    figures = (await readFigures(platform, [handle])).get(handle)!;
  } catch (error) {
    console.error("[creator-stats] check", platform, error);
    return fail("Gagal mengambil data. Coba lagi sebentar.", 502);
  }
  const check = { platform, handle, ...figures, fetched_at: new Date().toISOString(), window_days: WINDOW_DAYS };
  if (check.followers !== null) {
    const { error } = await supabase.from("account_checks").upsert(check);
    if (error) {
      console.error("[creator-stats] save check", error.message);
      return fail("Statistik terambil, tapi gagal disimpan.", 500);
    }
  }
  return NextResponse.json({ check, cached: false });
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
  if (!parsed.success) return fail("Pilih kreator atau isi username yang benar.", 400);
  if ("account" in parsed.data) return checkAccount(supabase, parsed.data.account.platform, parsed.data.account.handle);
  const ids = parsed.data.profile_ids;

  // The accounts come from the creators' own profile links, never from the browser.
  const [links, known] = await Promise.all([
    supabase.from("profile_links").select("profile_id,url,block_type,content").in("profile_id", ids).order("sort_order"),
    supabase.from("creator_stats").select("profile_id,platform,handle,fetched_at,window_days").in("profile_id", ids),
  ]);
  if (links.error || known.error) return fail("Gagal membaca data kreator.", 500);
  const handles = handlesByProfile((links.data ?? []) as LinkRow[]);
  const recent = (profileId: string, platform: StatPlatform, handle: string) =>
    (known.data ?? []).some((row) => row.profile_id === profileId && row.platform === platform && row.handle === handle && isRecent(row));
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
      const figures = await readFigures(platform, names);
      const fetched_at = new Date().toISOString();
      for (const target of targets) rows.push({ profile_id: target.profileId, platform, handle: target.handle, ...figures.get(target.handle)!, fetched_at, window_days: WINDOW_DAYS });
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
