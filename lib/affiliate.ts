/**
 * Shopee affiliate links, in the format Shopee documents:
 * https://help.shopee.co.id/portal/10/article/184879
 */

/** Public by nature (it travels in every affiliate link). Empty means links go straight to the product. */
export const SHOPEE_AFFILIATE_ID = "11380691468";

/** Shows up in the Shopee affiliate report, so sales from this panel can be told apart. */
const SUB_ID = "picnicclub-riset";

export function affiliateUrl(productUrl: string, affiliateId: string = SHOPEE_AFFILIATE_ID): string {
  if (!/^\d+$/.test(affiliateId)) return productUrl;
  let url: URL;
  try {
    url = new URL(productUrl);
  } catch {
    return productUrl;
  }
  // Only Shopee Indonesia pages; TikTok Shop links have no equivalent format.
  if (url.protocol !== "https:" || url.hostname !== "shopee.co.id") return productUrl;
  const query = new URLSearchParams({ origin_link: productUrl, affiliate_id: affiliateId, sub_id: SUB_ID });
  return `https://s.shopee.co.id/an_redir?${query}`;
}
