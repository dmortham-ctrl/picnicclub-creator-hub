import { describe, expect, it } from "vitest";
import { affiliateUrl } from "@/lib/affiliate";

const product = "https://shopee.co.id/tas-selempang-i.229290641.11675904015";

describe("affiliateUrl", () => {
  it("wraps a Shopee product in the affiliate redirect", () => {
    const url = new URL(affiliateUrl(product, "12345"));
    expect(url.origin + url.pathname).toBe("https://s.shopee.co.id/an_redir");
    expect(url.searchParams.get("origin_link")).toBe(product);
    expect(url.searchParams.get("affiliate_id")).toBe("12345");
    expect(url.searchParams.get("sub_id")).toBe("picnicclub-riset");
  });

  it("leaves the link alone without a valid affiliate id", () => {
    expect(affiliateUrl(product, "")).toBe(product);
    expect(affiliateUrl(product, "abc")).toBe(product);
  });

  it("leaves non-Shopee and malformed links alone", () => {
    const tiktok = "https://www.tokopedia.com/toko/produk-123";
    expect(affiliateUrl(tiktok, "12345")).toBe(tiktok);
    expect(affiliateUrl("https://shopee.co.id.evil.test/x", "12345")).toBe("https://shopee.co.id.evil.test/x");
    expect(affiliateUrl("bukan link", "12345")).toBe("bukan link");
  });
});
