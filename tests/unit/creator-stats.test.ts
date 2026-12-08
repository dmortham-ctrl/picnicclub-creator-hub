import { describe, expect, it } from "vitest";
import { handleFromUrl, handlesByProfile, instagramFigures, median, parseAccountInput, tiktokFigures } from "@/lib/creator-stats";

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
  it("summarises TikTok videos of the asked account only, keeping no contacts", () => {
    const post = (views: number, username = "saya") => ({ views, likes: 10, comments: 5, shares: 5, channel: { username, followers: 3854 }, emails: ["a@b.com"] });
    const figures = tiktokFigures([post(1000), post(3000), post(9999, "lain")], "saya");
    expect(figures).toEqual({ followers: 3854, median_views: 2000, engagement_percent: 1, posts_counted: 2, note: null });
    expect(tiktokFigures([], "saya").note).toMatch(/privat/);
  });
  it("summarises Instagram against followers, skipping hidden likes and pinned posts", () => {
    const profile = { username: "Saya", followersCount: 1000, latestPosts: [{ likesCount: 40, commentsCount: 10 }, { likesCount: -1, commentsCount: 3 }, { likesCount: 900, commentsCount: 0, isPinned: true }] };
    expect(instagramFigures([profile], "saya")).toMatchObject({ followers: 1000, engagement_percent: 5, posts_counted: 1 });
    expect(instagramFigures([{ username: "saya", error: "not_found" }], "saya").note).toBe("Akun tidak ditemukan");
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
