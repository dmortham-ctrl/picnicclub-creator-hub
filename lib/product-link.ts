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

/** TikTok's search with the words already typed in, on the web (works on a computer; a copied link or export uses this). */
export const tiktokSearchUrl = (term: string) => `https://www.tiktok.com/search?${new URLSearchParams({ q: term })}`;

/** The same search inside the TikTok app (tested on a phone, 18 December 2026): opens the app's search with the words typed in. */
export const tiktokAppSearchUrl = (term: string) => `snssdk1233://search?keyword=${encodeURIComponent(term)}`;

/** The words a product name is searched by. */
export const productSearchTerm = (title: string) => searchTerm(title);

/** Promo tags such as "[HARGA DISKON]" or "【12.12】" are not part of the product's name and narrow a search too far. */
function searchTerm(title: string): string {
  const name = title.replace(/\[[^\]]*\]|【[^】]*】/g, " ").trim() || title;
  return name.split(/\s+/).slice(0, SEARCH_WORDS).join(" ");
}

/**
 * Where a product button should lead: the product page (with the affiliate ID on Shopee), or a Tokopedia search
 * for its name when the stored page does not open (a TikTok search, where these products are sold).
 */
export function productLink(productUrl: string, title: string): { href: string; isSearch: boolean } {
  if (!isBlockedProductPage(productUrl)) return { href: affiliateUrl(productUrl), isSearch: false };
  return { href: tiktokSearchUrl(searchTerm(title)), isSearch: true };
}
