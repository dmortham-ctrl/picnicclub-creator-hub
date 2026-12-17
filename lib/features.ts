/**
 * Feature switches. Flip a flag to turn a feature off (or back on) site-wide
 * without deleting any code or data.
 *
 * RATECARD_ENABLED — the Rate Card generator + the "ratecard" minisite block.
 * When false: the dashboard menu, the "add block" option, the AI endpoint and
 * the public rendering are all hidden. Existing rate-card rows stay untouched
 * in the database, so turning it back on restores them as-is.
 */
export const RATECARD_ENABLED = false;

/**
 * Riset Produk (app/userpanel/riset, open to every account since 17 December 2026): parts switched off for now.
 *
 * RISET_ADMIN_TOOLS_VISIBLE: the "Impor manual" button, the "CMS" shortcut and the scrape history.
 * RISET_NICHE_ENABLED: the "Niche saya" keywords. Saved niches stay in the database and in the daily rotation.
 */
export const RISET_ADMIN_TOOLS_VISIBLE: boolean = false;
export const RISET_NICHE_ENABLED: boolean = false;

/**
 * APIFY_ENABLED: the paid scrapers behind Riset Produk (daily product search, trend lists, buyer reviews). Off since
 * 17 December 2026: TikTok Shop and Shopee data now come from the MCN's own dashboards (lib/riset-mcn.ts). Trends
 * have no free source, so they stop updating. The creator statistics tool has its own routes and still uses Apify.
 */
export const APIFY_ENABLED: boolean = false;
