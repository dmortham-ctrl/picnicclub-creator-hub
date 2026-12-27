import { demoLinks, demoProfiles } from "./demo-data";
import { getPublicSupabase } from "./supabase-server";
import { isReservedUsername } from "./validation";
import { CatalogEntry, Profile, ProfileLink, ProfileStats } from "./types";

function withLevel(profile: Profile): Profile {
  return { ...profile, level: profile.level ?? (profile.is_featured ? "All Star" : "Rising") };
}

export async function getPublishedProfiles(): Promise<Profile[]> {
  const supabase = getPublicSupabase();
  if (!supabase) return demoProfiles.filter((profile) => profile.status === "published");
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("status", "published")
    .order("featured_order");
  return ((data as Profile[] | null) ?? []).map(withLevel);
}

/** Active links per profile id, for every profile (read in pages of 1000 rows). */
export async function getLinkCounts(): Promise<Map<string, number>> {
  const supabase = getPublicSupabase();
  const rows: { profile_id: string }[] = supabase ? [] : demoLinks;
  if (supabase) {
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase.from("profile_links").select("profile_id").eq("is_active", true).order("id").range(from, from + 999);
      // Failing loudly keeps the last good sitemap instead of publishing one with every minisite missing.
      if (error) throw new Error(error.message);
      rows.push(...(data ?? []));
      if ((data?.length ?? 0) < 1000) break;
    }
  }
  const counts = new Map<string, number>();
  for (const row of rows) counts.set(row.profile_id, (counts.get(row.profile_id) ?? 0) + 1);
  return counts;
}

export async function getProfile(
  username: string,
): Promise<{ profile: Profile; links: ProfileLink[] } | null> {
  const normalized = decodeURIComponent(username).replace(/^@/, "").trim().toLowerCase();
  if (!normalized || isReservedUsername(normalized)) return null;

  const supabase = getPublicSupabase();
  if (!supabase) {
    const profile = demoProfiles.find(
      (item) => item.username.toLowerCase() === normalized && item.status === "published",
    );
    return profile
      ? { profile: withLevel(profile), links: demoLinks.filter((link) => link.profile_id === profile.id) }
      : null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", normalized)
    .eq("status", "published")
    .maybeSingle();
  if (!profile) return null;

  const { data: links } = await supabase
    .from("profile_links")
    .select("*")
    .eq("profile_id", profile.id)
    .eq("is_active", true)
    .order("sort_order");
  return { profile: withLevel(profile as Profile), links: (links as ProfileLink[]) ?? [] };
}

/** Every published creator with the numbers from the TikTok Shop report (null when the report has none). */
export async function getCatalog(): Promise<CatalogEntry[]> {
  const profiles = await getPublishedProfiles();
  const supabase = getPublicSupabase();
  if (!supabase) return profiles.map((profile) => ({ profile, stats: null }));
  const { data } = await supabase.from("profile_stats").select("*").limit(2000);
  const stats = new Map(((data as ProfileStats[] | null) ?? []).map((row) => [row.profile_id, row]));
  return profiles.map((profile) => ({ profile, stats: stats.get(profile.id) ?? null }));
}

export async function getCreatorDetail(username: string): Promise<{ profile: Profile; stats: ProfileStats | null; tiktok: string | null } | null> {
  const found = await getProfile(username);
  if (!found) return null;
  const supabase = getPublicSupabase();
  let stats: ProfileStats | null = null;
  if (supabase) {
    const { data } = await supabase.from("profile_stats").select("*").eq("profile_id", found.profile.id).maybeSingle();
    stats = (data as ProfileStats | null) ?? null;
  }
  const tiktok = found.links.map((link) => link.url.match(/tiktok\.com\/@([A-Za-z0-9._]+)/i)?.[1]).find(Boolean) ?? null;
  return { profile: found.profile, stats, tiktok };
}

/** The creators at the top of the ranking (by sales in the TikTok Shop report), with the public TikTok numbers shown beside them. Creators flagged home_hidden stay in the catalog but not here. */
export async function getTopCreators(limit: number): Promise<CatalogEntry[]> {
  const catalog = await getCatalog();
  return catalog
    .filter((entry) => entry.stats?.ranking != null && !entry.stats.home_hidden && entry.profile.avatar_url)
    .sort((a, b) => (a.stats?.ranking ?? 0) - (b.stats?.ranking ?? 0))
    .slice(0, limit);
}
