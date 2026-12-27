import type { MetadataRoute } from "next";
import { getLinkCounts, getPublishedProfiles } from "@/lib/data";
import { isThinMinisite } from "@/lib/seo";

const BASE = "https://picnicclub.id";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [profiles, linkCounts] = await Promise.all([getPublishedProfiles(), getLinkCounts()]);
  const now = new Date();

  return [
    { url: BASE, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/creators`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/contact`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/join`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/join-shopee`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/panduan/mcn-tiktok`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/panduan/cara-daftar-affiliate-tiktok`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/panduan/affiliator-adalah`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/pelanggaran`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${BASE}/terms`, changeFrequency: "yearly", priority: 0.2 },
    // /creators/<username> names /<username> as its canonical address, so only the minisite is listed.
    ...profiles
      .filter((profile) => !isThinMinisite(profile, linkCounts.get(profile.id) ?? 0))
      .map((profile) => ({
        url: `${BASE}/${profile.username}`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
  ];
}
