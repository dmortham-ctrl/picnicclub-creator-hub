import { describe, expect, it } from "vitest";
import { normalizeReviews, reviewStats, scrubReview, summaryForBrief, summarySchema } from "@/lib/riset-ulasan";
import { buildPrompt } from "@/lib/riset-konten";

describe("scrubReview", () => {
  it("drops contacts that reviewers type into the text", () => {
    const text = scrubReview("Bahannya adem.\nFacebook : @Budi Santoso, wa: 0812-3456-7890 ig @budi.s cek https://x.id/a email a@b.com");
    expect(text).toContain("Bahannya adem.");
    expect(text).not.toMatch(/budi|0812|https|a@b/i);
  });
  it("keeps sizes and weights", () => {
    expect(scrubReview("BB 51kg TB 151cm size 32, pas")).toBe("BB 51kg TB 151cm size 32, pas");
  });
});

describe("normalizeReviews", () => {
  const item = { review_id: "1", review_rating: 3, review_text: "Jahitannya kurang rapi", sku_specification: "BLACK, 32", reviewer_name: "Budi" };
  it("keeps rating, text and variant only, once per review", () => {
    expect(normalizeReviews([item, item, { review_id: "2", review_rating: 5, review_text: "ok" }, null, {}])).toEqual([{ rating: 3, text: "Jahitannya kurang rapi", variant: "BLACK, 32" }]);
  });
});

describe("reviewStats", () => {
  it("shows how rare low ratings really are", () => {
    expect(reviewStats([{ overall_rating: 4.8, rating_result: { "1": "251", "2": "129", "3": "414", "4": "2582", "5": "27100" } }])).toEqual({ average: 4.8, total: 30476, low_percent: 2.6 });
    expect(reviewStats([{}])).toBeNull();
  });
});

describe("summarySchema", () => {
  it("cuts a long list instead of rejecting the whole summary", () => {
    const many = Array.from({ length: 9 }, (_, i) => `Poin ${i}`);
    const parsed = summarySchema.parse({ praise: many, complaints: many, tips: [] });
    expect([parsed.praise.length, parsed.complaints.length]).toEqual([5, 6]);
  });
});

describe("summaryForBrief", () => {
  const base = { title: "Celana cargo", category: null, platform: "tiktok", angle: "review_jujur", durationSec: 30, persona: null, notes: "" };
  it("adds the buyers' points to the content brief", () => {
    const reviews = summaryForBrief({ praise: ["Banyak kantong"], complaints: ["Ukuran tidak sesuai"], tips: [] });
    expect(buildPrompt({ ...base, reviews })).toContain("Dikeluhkan sebagian pembeli: Ukuran tidak sesuai");
  });
  it("adds nothing without a summary", () => {
    expect(summaryForBrief(null)).toBe("");
    expect(summaryForBrief({ praise: [], complaints: [], tips: [] })).toBe("");
    expect(buildPrompt(base)).not.toContain("ulasan");
  });
});
