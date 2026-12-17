import { describe, expect, it } from "vitest";
import { productLink } from "@/lib/product-link";

const blocked = "https://shop-id.tokopedia.com/pdp/1729573967114372515";

describe("productLink", () => {
  it("searches by name when the stored page does not open", () => {
    const link = productLink(blocked, "[HARGA DISKON] DAZZLE ME Ink-Vinyl Lip Lacquer 【12.12】");
    const url = new URL(link.href);
    expect(link.isSearch).toBe(true);
    expect(url.origin + url.pathname).toBe("https://www.tokopedia.com/search");
    expect(url.searchParams.get("q")).toBe("DAZZLE ME Ink-Vinyl Lip Lacquer");
  });

  it("keeps the search short and never empty", () => {
    const long = Array.from({ length: 30 }, (_, i) => `kata${i}`).join(" ");
    expect(new URL(productLink(blocked, long).href).searchParams.get("q")?.split(" ")).toHaveLength(12);
    expect(new URL(productLink(blocked, "[PROMO]").href).searchParams.get("q")).toBe("[PROMO]");
  });

  it("opens working pages directly", () => {
    const tokopedia = "https://www.tokopedia.com/toko/produk-123";
    expect(productLink(tokopedia, "x")).toEqual({ href: tokopedia, isSearch: false });
  });

  it("still adds the affiliate ID to Shopee links", () => {
    const link = productLink("https://shopee.co.id/tas-i.1.2", "Tas");
    expect(link.isSearch).toBe(false);
    expect(link.href).toContain("s.shopee.co.id/an_redir");
  });
});
