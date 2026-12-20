import type { MetadataRoute } from "next";
import { getPublishedProfiles } from "@/lib/data";

const BASE = "https://picnicclub.id";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const profiles = await getPublishedProfiles();
  const now = new Date();

  return [
    { url: BASE, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/creators`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE}/join`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/join-shopee`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/panduan/mcn-tiktok`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/panduan/cara-daftar-affiliate-tiktok`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/panduan/affiliator-adalah`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/pelanggaran`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${BASE}/terms`, changeFrequency: "yearly", priority: 0.2 },
    ...profiles.map((profile) => ({
      url: `${BASE}/creators/${profile.username}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    ...profiles.map((profile) => ({
      url: `${BASE}/${profile.username}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
