import { describe, expect, it } from "vitest";
import { TREND_SEGMENTS, dueTrends, normalizeHashtags, normalizeVideos } from "@/lib/riset-tren";

describe("normalizeHashtags", () => {
  it("keeps the ranking figures and drops rows without a TikTok link", () => {
    const rows = normalizeHashtags([
      { Rank: 1, Hashtag: "#promo1212", Posts: 50748, "Video Views": 32860283, "Trend Direction": "up", "TikTok URL": "https://www.tiktok.com/tag/promo1212", "Top Creators": [{}] },
      { Hashtag: "#x", "TikTok URL": "javascript:alert(1)" },
      null,
    ]);
    expect(rows).toEqual([{ rank: 1, tag: "promo1212", posts: 50748, views: 32860283, direction: "up", url: "https://www.tiktok.com/tag/promo1212" }]);
  });
});

describe("normalizeVideos", () => {
  it("shows organic views and engagement as a percentage, and never keeps the video file", () => {
    const [video] = normalizeVideos([
      {
        "Video Rank": 2,
        Title: "daster lowo etnik",
        "Author Handle": "@toko",
        Views: 7727437,
        Metrics: [{ metric: "Organic Views", value: 513785 }, { metric: "Engagement Rate", value: 0.0019 }],
        "Video TikTok URL": "https://www.tiktok.com/@toko/video/1",
        "Video File URL": "https://v.example/file.mp4",
        Cover: "https://p16-sign-sg.tiktokcdn.com/a.jpeg?x-expires=1",
        "Create Time": "2026-09-08T10:00:00.000Z",
      },
    ]);
    expect(video).toMatchObject({ views: 513785, engagement_percent: 0.19, posted_on: "2026-09-08" });
    expect(JSON.stringify(video)).not.toContain("file.mp4");
  });
});

describe("dueTrends", () => {
  const now = new Date("2026-12-14T20:00:00Z");
  const all = (fetched_at: string) => (["hashtag", "video"] as const).flatMap((kind) => TREND_SEGMENTS.map((segment) => ({ kind, segment: segment.key, fetched_at })));
  it("fetches everything the first time", () => {
    expect(dueTrends([], now)).toHaveLength(TREND_SEGMENTS.length * 2);
  });
  it("waits until the sixth day, then fetches again", () => {
    expect(dueTrends(all("2026-12-09T20:00:05Z"), now)).toHaveLength(0);
    expect(dueTrends(all("2026-12-08T20:00:05Z"), now)).toHaveLength(TREND_SEGMENTS.length * 2);
  });
  it("retries only what is missing", () => {
    expect(dueTrends(all("2026-12-14T00:00:00Z").slice(1), now).map((item) => `${item.kind}/${item.segment.key}`)).toEqual(["hashtag/semua"]);
  });
});
