import { describe, expect, it } from "vitest";
import { handleFromUrl, handlesByProfile, instagramFigures, median, parseAccountInput, tiktokFigures, tiktokQuietFigures, tiktokSlices } from "@/lib/creator-stats";

describe("handleFromUrl", () => {
  it("reads the account from profile links, ignoring tracking parameters", () => {
    expect(handleFromUrl("https://www.tiktok.com/@Mbambot_asli?_r=1&_t=ZS")).toEqual({ platform: "tiktok", handle: "mbambot_asli" });
    expect(handleFromUrl("instagram.com/hum4nimal/")).toEqual({ platform: "instagram", handle: "hum4nimal" });
  });
  it("ignores posts, other sites and lookalike hosts", () => {
    expect(handleFromUrl("https://www.instagram.com/p/AbC123/")).toBeNull();
    expect(handleFromUrl("https://www.instagram.com/reel/AbC123/")).toBeNull();
    expect(handleFromUrl("https://vt.tiktok.com/ZS123/")).toBeNull();
    expect(handleFromUrl("https://evil.com/?u=tiktok.com/@a_b")).toBeNull();
    expect(handleFromUrl(null)).toBeNull();
  });
});

describe("handlesByProfile", () => {
  it("prefers the social icons over other links", () => {
    const map = handlesByProfile([
      { profile_id: "a", url: "https://tiktok.com/@orang_lain", block_type: "link", content: null },
      { profile_id: "a", url: "", block_type: "social", content: { items: [{ url: "https://tiktok.com/@saya" }, { url: "https://instagram.com/saya.ig" }] } },
    ]);
    expect(map.get("a")).toEqual({ tiktok: "saya", instagram: "saya.ig" });
  });
});

describe("figures", () => {
  it("uses the median so one viral video does not stand for the rest", () => {
    expect(median([500, 700, 90_000])).toBe(700);
    expect(median([1, 4])).toBe(3);
    expect(median([])).toBeNull();
  });
  const now = new Date("2026-12-08T10:00:00Z");
  const post = (views: number, username = "saya") => ({ views, likes: 10, comments: 5, shares: 5, uploadedAt: now.getTime() / 1000 - 3600, channel: { username, followers: 3854 }, emails: ["a@b.com"] });

  it("covers the 30 days up to two days ago with ranges that neither overlap nor leave gaps", () => {
    const slices = tiktokSlices(now);
    expect(slices[0].until).toBe("2026-11-08");
    expect(slices[slices.length - 1].since).toBe("2026-12-06");
    slices.slice(1).forEach((slice, i) => expect(slice.until).toBe(slices[i].since));
  });
  it("summarises TikTok videos of the asked account only, keeping no contacts", () => {
    const figures = tiktokFigures([[post(1000)], [post(3000), post(9999, "lain")]], "saya");
    expect(figures).toEqual({ followers: 3854, median_views: 2000, engagement_percent: 1, posts_counted: 2, note: null });
    expect(tiktokFigures([[], []], "saya").note).toMatch(/privat/);
  });
  it("says it is a sample when a slice hits its limit", () => {
    const full = Array.from({ length: 30 }, () => post(100));
    expect(tiktokFigures([full, [post(100)]], "saya").note).toMatch(/sampel 31/);
  });
  it("tells an inactive account from one that only just posted", () => {
    const old = { ...post(5), uploadedAt: now.getTime() / 1000 - 90 * 86_400 };
    expect(tiktokQuietFigures([old], "saya", now)).toMatchObject({ followers: 3854, posts_counted: 0, note: "Tidak ada video dalam 30 hari terakhir" });
    expect(tiktokQuietFigures([post(5)], "saya", now).note).toMatch(/Baru unggah/);
    expect(tiktokQuietFigures([], "saya", now).followers).toBeNull();
  });
  it("summarises Instagram posts of the last 30 days against followers, skipping hidden likes and pinned posts", () => {
    const recent = "2026-12-01T00:00:00.000Z";
    const profile = {
      username: "Saya",
      followersCount: 1000,
      latestPosts: [
        { likesCount: 40, commentsCount: 10, timestamp: recent },
        { likesCount: -1, commentsCount: 3, timestamp: recent },
        { likesCount: 900, commentsCount: 0, isPinned: true, timestamp: recent },
        { likesCount: 700, commentsCount: 0, timestamp: "2026-09-01T00:00:00.000Z" },
      ],
    };
    expect(instagramFigures([profile], "saya", now)).toMatchObject({ followers: 1000, engagement_percent: 5, posts_counted: 1 });
    expect(instagramFigures([{ username: "saya", error: "not_found" }], "saya", now).note).toBe("Akun tidak ditemukan");
  });
});

describe("parseAccountInput", () => {
  it("takes a username for the chosen platform, or a link that decides it", () => {
    expect(parseAccountInput(" @Meydy.Chairany ", "tiktok")).toEqual({ platform: "tiktok", handle: "meydy.chairany" });
    expect(parseAccountInput("https://www.instagram.com/saya.ig/?hl=id", "tiktok")).toEqual({ platform: "instagram", handle: "saya.ig" });
  });
  it("rejects names with spaces, short links and other addresses", () => {
    expect(parseAccountInput("nama lengkap", "tiktok")).toBeNull();
    expect(parseAccountInput("https://vt.tiktok.com/ZS123/", "tiktok")).toBeNull();
    expect(parseAccountInput("https://evil.com/x", "instagram")).toBeNull();
  });
});
