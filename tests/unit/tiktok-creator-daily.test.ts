import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { API_CATEGORIES, RANKED_CATEGORIES } from "@/lib/tiktok-creator-categories";
import { additions, sparkline } from "@/lib/tiktok-creator-trend";

const rpc = vi.hoisted(() => vi.fn());
const searchPage = vi.hoisted(() => vi.fn());
const fetchProductsByIds = vi.hoisted(() => vi.fn());
vi.mock("@/lib/riset-pipeline", () => ({ db: () => ({ rpc }), secret: () => "s" }));
vi.mock("@/lib/tiktok-creator-products", () => ({ searchPage, fetchProductsByIds }));

import { parseAvatar, withAvatars } from "@/lib/tiktok-avatars";
import { withCategories } from "@/lib/tiktok-bestsellers";
import { collect, nextJob, nextList } from "@/lib/tiktok-creator-daily";
import { seal, ShopApiError } from "@/lib/tiktok-shop";
import { gmvRange, toTopCreator, toTopVideo } from "@/lib/tiktok-top-lists";

const config = { appKey: "k", appSecret: "rahasia" };
const job = (category: string, patch = {}) => ({ category, next_page: "", pages: 0, fetched: 0, errors: 0, done: false, ...patch });
const connection = { tokens: seal(JSON.stringify({ access: "a", refresh: "r" }), "rahasia"), access_expires_at: new Date(Date.now() + 86_400_000).toISOString() };
const calls = (name: string) => rpc.mock.calls.filter((call) => call[0] === name).map((call) => call[1]);
const last = API_CATEGORIES[API_CATEGORIES.length - 1].name;
const allButLast = API_CATEGORIES.slice(0, -1).map((item) => job(item.name, { done: true }));

function claimWith(jobs: unknown[], more = {}) {
  rpc.mockImplementation(async (name: string) => ({ data: name === "tiktok_api_claim" ? { day: "2026-12-31", hour: 12, jobs, lists: [], connection, shop: null, ...more } : null, error: null }));
}

beforeEach(() => {
  vi.useFakeTimers();
  rpc.mockReset();
  searchPage.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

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

  it("saves the rankings once the products are done, with affiliate details where there are any", async () => {
    const jobs = API_CATEGORIES.map((item) => job(item.name, { done: true }));
    const lists = ["7D", "30D"].flatMap((slot) => RANKED_CATEGORIES.map((item) => ({ slot, category: item.name, saved_on: "2026-12-31" }))).filter((row) => row.slot !== "30D" || row.category !== "Shoes");
    const shop = { ...connection, cipher: "c" };
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ code: 1, message: "latest date is 2026-12-29" })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ code: 0, data: { products: [{ id: "1", rank: 1, name: "Sepatu", gmv_range: "IDR10.5~IDR20" }, { id: "2", rank: 2, name: "Sandal" }] } })));
    vi.stubGlobal("fetch", fetch);
    fetchProductsByIds.mockResolvedValue([{ id: "1", price: "50000", commission: 10, earning: 5000, sold: 7, image: "https://x/1.jpg" }, { id: "2", price: "30000", commission: null, earning: null, sold: 3, image: "" }]);

    claimWith(jobs, { lists, shop, hour: 9 });
    expect(await collect(config)).toMatchObject({ pages: 0 });
    claimWith(jobs, { lists, shop });
    expect(await collect(config)).toMatchObject({ pages: 1 });
    expect(new URL(fetch.mock.calls[1][0]).searchParams.get("category_id")).toBe("601352");
    expect(calls("tiktok_api_save_bestsellers")).toHaveLength(1);
    expect(calls("tiktok_api_save_bestsellers")[0]).toMatchObject({
      p_slot: "30D",
      p_category: "Shoes",
      p_until: "2026-12-29",
      p_rows: [{ id: "1", open: true, total: 7, gmv_min: 10.5, gmv_max: 20 }, { id: "2", open: false, total: 3, price: "30000" }],
    });
  });

  it("saves the videos and creators last, and only figures TikTok gave", async () => {
    const jobs = API_CATEGORIES.map((item) => job(item.name, { done: true }));
    const lists = ["7D", "30D"].flatMap((slot) => RANKED_CATEGORIES.map((item) => ({ slot, category: item.name, saved_on: "2026-12-31" })));
    const tops = ["1D", "7D", "30D"].map((slot) => ({ kind: "videos", slot, saved_on: "2026-12-31" })).concat([{ kind: "creators", slot: "1D", saved_on: "2026-12-31" }, { kind: "creators", slot: "30D", saved_on: "2026-12-31" }]);
    const fetch = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ code: 0, data: { creators: [{ rank: 1, user_name: "ayu.id", nick_name: "Ayu", gmv_range: "IDR1~IDR2", followers_count: 9 }] } }))).mockResolvedValueOnce(new Response(String.raw`{"avatarThumbUrl":"https://p16-common-sign.tiktokcdn.com/a.jpeg?x=1\u0026y=2"}`));
    vi.stubGlobal("fetch", fetch);
    claimWith(jobs, { lists, tops, shop: { ...connection, cipher: "c" } });
    expect(await collect(config)).toMatchObject({ pages: 1 });
    expect(new URL(fetch.mock.calls[0][0]).searchParams.get("author_type")).toBe("AFFILIATE");
    expect(calls("tiktok_api_save_top")).toMatchObject([{ p_kind: "creators", p_slot: "7D", p_until: "2026-12-30", p_items: [{ username: "ayu.id", followers: 9, likes: null, avatar: "https://p16-common-sign.tiktokcdn.com/a.jpeg?x=1&y=2" }] }]);
  });

  it("leaves a creator without a photo when TikTok does not answer", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    expect(await withAvatars([toTopCreator({ user_name: "ayu.id" })!])).toMatchObject([{ username: "ayu.id", avatar: "" }]);
    expect(parseAvatar('"avatarThumbUrl":"https://evil.example/a.jpg"')).toBe("");
  });

  it("adds the category and photo of each product in a video", async () => {
    fetchProductsByIds.mockResolvedValue([{ id: "9", root: "601352", image: "https://x/9.jpg" }, { id: "8", root: "1", image: "" }]);
    const video = toTopVideo({ rank: 1, id: "77", product_infos: [{ product_id: "9" }, { product_id: "8" }, { product_id: "7" }] })!;
    expect((await withCategories(config, "a", [video]))[0].products).toMatchObject([{ category: "Shoes", image: "https://x/9.jpg" }, { category: "", image: "" }, { category: "", image: "" }]);
  });

  it("reads videos and drops unusable ids", () => {
    expect(toTopVideo({ rank: 1, id: "77", nick_name: "A", views: "5", product_infos: [{ product_id: "9", product_name: "Tas" }, { product_id: "x" }] })).toMatchObject({ id: "77", views: 5, likes: null, products: [{ id: "9", name: "Tas" }] });
    expect(toTopVideo({ id: "../x" })).toBeNull();
    expect(toTopCreator({ user_name: "a/b", nick_name: "B" })).toMatchObject({ username: "", name: "B" });
  });

  it("skips a ranking that keeps failing and reads money ranges", () => {
    expect(nextList([], [job("7D:All", { errors: 10 })], "2026-12-31")).toMatchObject({ slot: "7D", category: { name: API_CATEGORIES[0].name } });
    expect(gmvRange("IDR5,124.96~IDR10794.5")).toEqual([5124.96, 10794.5]);
    expect(gmvRange(undefined)).toEqual([null, null]);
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
