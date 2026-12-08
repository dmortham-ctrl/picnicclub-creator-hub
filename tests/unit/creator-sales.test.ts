import { describe, expect, it } from "vitest";
import { salesFigures } from "@/lib/creator-sales";

const video = (revenue: number | null, extra: Record<string, unknown> = {}) => ({
  type: "video", creatorUsername: "Saya", creatorId: "678", url: "https://www.tiktok.com/@saya/video/1", title: "Jaket", revenue, views: 1000, isAd: true, adRevenueSharePercent: 80, publishedAt: "2026-11-20 10:00:00", ...extra,
});
const summary = { type: "notice", notice: "Run summary: 2 row(s) delivered" };

describe("salesFigures", () => {
  it("adds up the account's videos, best seller first, and how much came from ads", () => {
    const result = salesFigures([video(100), video(300, { isAd: false, adRevenueSharePercent: 0 }), video(999, { creatorUsername: "lain" }), summary], "saya");
    expect(result).toMatchObject({ kind: "ok", sales: { videos_counted: 2, revenue_usd: 400, ad_revenue_usd: 80, ad_videos: 1, views: 2000, creator_id: "678" } });
    expect(result.kind === "ok" && result.sales.top_videos[0].revenue_usd).toBe(300);
  });
  it("keeps 'sells nothing' apart from results that must not be saved", () => {
    expect(salesFigures([summary], "saya")).toMatchObject({ kind: "ok", sales: { videos_counted: 0 } });
    expect(salesFigures([{ type: "notice", notice: "Creator was not found" }], "saya").kind).toBe("failed");
    expect(salesFigures([video(null)], "saya").kind).toBe("failed");
    expect(salesFigures([video(5, { creatorUsername: "lain" })], "saya").kind).toBe("failed");
  });
  it("drops links that are not TikTok videos", () => {
    const result = salesFigures([video(5, { url: "javascript:alert(1)" })], "saya");
    expect(result.kind === "ok" && result.sales.top_videos[0].url).toBe("");
  });
});
