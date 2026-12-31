import { afterEach, describe, expect, it, vi } from "vitest";
import { searchTopProducts, SEARCH_PATH, toCreatorProduct } from "@/lib/tiktok-creator-products";
import { signRequest } from "@/lib/tiktok-shop";

const config = { appKey: "kunci", appSecret: "rahasia" };
const reply = (data: unknown) => new Response(JSON.stringify({ code: 0, data }));
const items = (from: number, count: number) => Array.from({ length: count }, (_, i) => ({ id: String(from + i) }));

afterEach(() => vi.unstubAllGlobals());

describe("creator product search", () => {
  it("signs the body it sends and follows the pages until 100 products", async () => {
    let page = 0;
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => reply({ products: items(page++ * 20, 20), next_page_token: `h${page}` }));
    vi.stubGlobal("fetch", fetch);
    expect(await searchTopProducts(config, "akses", "601755")).toHaveLength(100);
    expect(fetch).toHaveBeenCalledTimes(5);
    const [url, init] = fetch.mock.calls[1];
    const parsed = new URL(url);
    const query = Object.fromEntries(parsed.searchParams);
    expect(parsed.pathname).toBe(SEARCH_PATH);
    expect(query).toMatchObject({ page_size: "20", sort_field: "units_sold", sort_order: "DESC", page_token: "h1" });
    expect(init.body).toBe('{"category":{"id":"601755"}}');
    expect(query.sign).toBe(signRequest(SEARCH_PATH, query, "rahasia", init.body as string));
  });

  it("stops at the last page and skips repeats", async () => {
    const pages = [{ products: items(0, 20), next_page_token: "a" }, { products: items(10, 20), next_page_token: "" }];
    vi.stubGlobal("fetch", vi.fn(async () => reply(pages.shift())));
    expect(await searchTopProducts(config, "akses", "601755")).toHaveLength(30);
  });

  it("reads price, commission and category", () => {
    expect(toCreatorProduct({ id: "1", units_sold: 5, sales_price: { currency: "IDR", minimum_amount: "15000" }, commission: { rate: 1234 }, detail_link: "javascript:x", category_chains: [{ local_name: "A" }, { local_name: "B" }] })).toMatchObject({ sold: 5, price: "15000", currency: "IDR", commission: 12.34, link: "", category: "A > B" });
  });
});
