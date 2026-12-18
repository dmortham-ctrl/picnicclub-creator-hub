import { describe, expect, it } from "vitest";
import { productLink, productSearchTerm, tiktokAppSearchUrl } from "@/lib/product-link";

const blocked = "https://shop-id.tokopedia.com/pdp/1729573967114372515";

describe("productLink", () => {
  it("searches by name when the stored page does not open", () => {
    const link = productLink(blocked, "[HARGA DISKON] DAZZLE ME Ink-Vinyl Lip Lacquer 【12.12】");
    expect(link.isSearch).toBe(true);
    expect(link.href).toBe("https://www.tiktok.com/search?q=DAZZLE+ME+Ink-Vinyl+Lip+Lacquer");
    expect(tiktokAppSearchUrl(productSearchTerm("[HARGA DISKON] DAZZLE ME Lip 【12.12】"))).toBe("snssdk1233://search?keyword=DAZZLE%20ME%20Lip");
  });

  it("keeps the search short and never empty", () => {
    const long = Array.from({ length: 30 }, (_, i) => `kata${i}`).join(" ");
    const term = (title: string) => new URL(productLink(blocked, title).href).searchParams.get("q") ?? "";
    expect(term(long).split(" ")).toHaveLength(12);
    expect(term("[PROMO]")).toBe("[PROMO]");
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
