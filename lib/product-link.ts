import { affiliateUrl } from "@/lib/affiliate";

/** How many words of a product name go into the search box: enough to find it, short enough to match. */
const SEARCH_WORDS = 12;

/**
 * "https://shop-id.tokopedia.com/pdp/<id>" (what one TikTok Shop source returns) answers "not available in your
 * country or region" in a desktop browser (checked 17 December 2026, 3 of 3).
 */
function isBlockedProductPage(productUrl: string): boolean {
  try {
    const url = new URL(productUrl);
    return url.hostname === "shop-id.tokopedia.com" && url.pathname.startsWith("/pdp/");
  } catch {
    return false;
  }
}

/** TikTok Shop's own search, opened with the words already typed in its search box (made for phones; blank on a desktop browser). */
export const tiktokShopSearchUrl = (term: string) => `https://www.tiktok.com/shop/s/${encodeURIComponent(term)}`;

/** Promo tags such as "[HARGA DISKON]" or "【12.12】" are not part of the product's name and narrow a search too far. */
function searchTerm(title: string): string {
  const name = title.replace(/\[[^\]]*\]|【[^】]*】/g, " ").trim() || title;
  return name.split(/\s+/).slice(0, SEARCH_WORDS).join(" ");
}

/**
 * Where a product button should lead: the product page (with the affiliate ID on Shopee), or a Tokopedia search
 * for its name when the stored page does not open (a TikTok Shop search, where these products are sold).
 */
export function productLink(productUrl: string, title: string): { href: string; isSearch: boolean } {
  if (!isBlockedProductPage(productUrl)) return { href: affiliateUrl(productUrl), isSearch: false };
  return { href: tiktokShopSearchUrl(searchTerm(title)), isSearch: true };
}
