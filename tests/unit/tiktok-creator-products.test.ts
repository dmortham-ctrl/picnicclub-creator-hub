import { afterEach, describe, expect, it, vi } from "vitest";
import { searchPage, SEARCH_PATH, toCreatorProduct } from "@/lib/tiktok-creator-products";
import { API_CATEGORIES } from "@/lib/tiktok-creator-categories";
import { MARKET_CATEGORIES } from "@/lib/riset-market";
import { signRequest } from "@/lib/tiktok-shop";

const config = { appKey: "kunci", appSecret: "rahasia" };
const reply = (data: unknown) => new Response(JSON.stringify({ code: 0, data }));
afterEach(() => vi.unstubAllGlobals());

describe("creator product search", () => {
  it("lists every category once", () => {
    expect(API_CATEGORIES).toHaveLength(28);
    expect(new Set(API_CATEGORIES.map((item) => item.id)).size).toBe(28);
    expect(Object.keys(MARKET_CATEGORIES).filter((name) => !API_CATEGORIES.some((item) => item.name === name))).toEqual([]);
  });

  it("signs the body it sends for a category page", async () => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => reply({ products: [{ id: "1", category_chains: [{ id: "9", local_name: "Shoes" }] }], next_page_token: "h2" }));
    vi.stubGlobal("fetch", fetch);
    expect(await searchPage(config, "akses", "601755", "h1")).toMatchObject({ next: "h2", products: [{ id: "1" }] });
    const [url, init] = fetch.mock.calls[0];
    const parsed = new URL(url);
    const query = Object.fromEntries(parsed.searchParams);
    expect(parsed.pathname).toBe(SEARCH_PATH);
    expect(query).toMatchObject({ page_size: "20", sort_field: "units_sold", sort_order: "DESC", page_token: "h1" });
    expect(init.body).toBe('{"category":{"id":"601755"}}');
    expect(query.sign).toBe(signRequest(SEARCH_PATH, query, "rahasia", init.body as string));
  });

  it("never works out a commission from the price before discount", () => {
    expect(toCreatorProduct({ id: "1", sales_price: { currency: "IDR", minimum_amount: "0" }, original_price: { currency: "IDR", minimum_amount: "20000" }, commission: { rate: 500 } })).toMatchObject({ price: "20000", earning: null });
    expect(toCreatorProduct({ id: "3", original_price: { currency: "IDR", minimum_amount: "716000" }, commission: { rate: 200, amount: "3980" } })).toMatchObject({ price: "199000", earning: 3980 });
    expect(toCreatorProduct({ id: "2", sales_price: { currency: "IDR", minimum_amount: "0" } }).price).toBeNull();
  });

  it("reads price, commission and category", () => {
    expect(toCreatorProduct({ id: "1", units_sold: 5, sales_price: { currency: "IDR", minimum_amount: "15000" }, commission: { rate: 1234 }, detail_link: "javascript:x", category_chains: [{ local_name: "A" }, { local_name: "B" }] })).toMatchObject({ sold: 5, price: "15000", currency: "IDR", commission: 12.34, link: "", category: "A > B" });
  });
});
