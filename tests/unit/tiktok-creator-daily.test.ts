import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { API_CATEGORIES } from "@/lib/tiktok-creator-categories";
import { additions, sparkline } from "@/lib/tiktok-creator-trend";

const rpc = vi.hoisted(() => vi.fn());
const searchPage = vi.hoisted(() => vi.fn());
vi.mock("@/lib/riset-pipeline", () => ({ db: () => ({ rpc }), secret: () => "s" }));
vi.mock("@/lib/tiktok-creator-products", () => ({ searchPage }));

import { collect, nextJob } from "@/lib/tiktok-creator-daily";
import { seal, ShopApiError } from "@/lib/tiktok-shop";

const config = { appKey: "k", appSecret: "rahasia" };
const job = (category: string, patch = {}) => ({ category, next_page: "", pages: 0, fetched: 0, errors: 0, done: false, ...patch });
const connection = { tokens: seal(JSON.stringify({ access: "a", refresh: "r" }), "rahasia"), access_expires_at: new Date(Date.now() + 86_400_000).toISOString() };
const calls = (name: string) => rpc.mock.calls.filter((call) => call[0] === name).map((call) => call[1]);
const last = API_CATEGORIES[API_CATEGORIES.length - 1].name;
const allButLast = API_CATEGORIES.slice(0, -1).map((item) => job(item.name, { done: true }));

function claimWith(jobs: unknown[]) {
  rpc.mockImplementation(async (name: string) => ({ data: name === "tiktok_api_claim" ? { day: "2026-12-31", jobs, connection } : null, error: null }));
}

beforeEach(() => {
  vi.useFakeTimers();
  rpc.mockReset();
  searchPage.mockReset();
});
afterEach(() => vi.useRealTimers());

describe("daily product record", () => {
  it("carries on with the first category that is not done", () => {
    expect(nextJob([])?.category.name).toBe(API_CATEGORIES[0].name);
    expect(nextJob([job(API_CATEGORIES[0].name, { done: true })])?.category.name).toBe(API_CATEGORIES[1].name);
    expect(nextJob([job(API_CATEGORIES[0].name, { errors: 10 })])?.category.name).toBe(API_CATEGORIES[1].name);
    expect(nextJob(API_CATEGORIES.map((item) => job(item.name, { done: true })))).toBeNull();
  });

  it("resumes from the saved page and finishes the category", async () => {
    claimWith([...allButLast, job(last, { next_page: "h3", pages: 2, fetched: 40 })]);
    searchPage.mockResolvedValue({ products: [{ id: "1", title: "Cincin", price: "20000", sold: 5 }, { id: "2", title: "Free gift", price: "20000", sold: 9 }], next: "" });
    expect(await collect(config)).toMatchObject({ pages: 1 });
    expect(searchPage).toHaveBeenCalledWith(config, "a", API_CATEGORIES[API_CATEGORIES.length - 1].id, "h3");
    expect(calls("tiktok_api_save_page")[0]).toMatchObject({ p_day: "2026-12-31", p_category: last, p_fetched: 41, p_done: true, p_products: [{ id: "1" }] });
  });

  it("stops at a rate limit without marking the category as failed, but marks other errors", async () => {
    claimWith(allButLast);
    searchPage.mockRejectedValueOnce(new ShopApiError(36009002, "Too many requests"));
    await collect(config);
    expect(calls("tiktok_api_release")[0]).toMatchObject({ p_failed: null });
    searchPage.mockRejectedValueOnce(new ShopApiError(1, "rusak"));
    await collect(config);
    expect(calls("tiktok_api_release")[1]).toMatchObject({ p_failed: last });
  });

  it("does nothing while another run holds the job", async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    expect(await collect(config)).toMatchObject({ pages: 0 });
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("draws a line only from recorded days", () => {
    expect(additions([{ day: "a", sold: 10 }, { day: "b", sold: 15 }, { day: "c", sold: 40 }])).toEqual([5, 25]);
    expect(additions(null)).toEqual([]);
    expect(sparkline([5], 200, 36)).toBe("");
    expect(sparkline([5, 25], 200, 36)).toBe("0.0,34.0 200.0,2.0");
  });
});
