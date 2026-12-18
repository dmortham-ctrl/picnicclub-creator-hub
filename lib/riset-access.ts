/**
 * Riset Produk is open to members who show their Picnic Club page in the "Website" field of their TikTok profile. Only
 * that field counts: members are told not to write the address as text in the bio, because TikTok can sanction
 * accounts for that. The server reads the field from the profile page, and the profile-embed page tells whether the
 * account exists. picnicclub.id/username and the older picnicclub.id/@username are both accepted.
 */

/**
 * How long one successful check keeps the access open. Every entry into Riset checks the TikTok profile again first,
 * so this only matters for a member who skips the panel (or whose check could not reach TikTok): a removed link ends
 * their access within a day.
 */
export const ACCESS_DAYS = 1;

/** A TikTok username from "@name", "name" or a profile link. Null when it cannot be one. */
export function parseTikTokHandle(input: string): string | null {
  const text = input.trim();
  const fromLink = text.match(/tiktok\.com\/@([A-Za-z0-9._]{1,24})/i)?.[1];
  const raw = (fromLink ?? text.replace(/^@/, "")).toLowerCase().replace(/\.+$/, "");
  return /^[a-z0-9._]{2,24}$/.test(raw) && !/^\.|\.\./.test(raw) ? raw : null;
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Whether the text (the Website field) is picnicclub.id/username; an @ before the name is accepted too, and a trailing full stop is fine. */
export function bioHasLink(bio: string, usernames: string[]): boolean {
  const text = bio.toLowerCase();
  return usernames.some((username) => {
    const name = username.trim().toLowerCase();
    if (!name) return false;
    return new RegExp(`(?:^|[^a-z0-9.-])(?:https?://)?(?:www\\.)?picnicclub\\.id/@?${escape(name)}(?![a-z0-9_-])(?!\\.[a-z0-9])`).test(text);
  });
}

/** "ok": the account exists; `bio` is its text and `link` the Website field (null when empty); `linkRead` is false when the profile page could not be read, so `link` is unknown. */
export type BioRead = { status: "ok"; bio: string; link: string | null; linkRead: boolean } | { status: "not-found" } | { status: "unreachable" };

/** The bio from the embed page's HTML, or null when the page has no profile in it. */
export function parseEmbedBio(html: string, handle: string): string | null {
  const json = html.match(/<script id="__FRONTITY_CONNECT_STATE__"[^>]*>([\s\S]*?)<\/script>/)?.[1];
  if (!json) return null;
  try {
    const data = JSON.parse(json)?.source?.data?.[`/embed/@${handle}`] as { userInfo?: { uniqueId?: string; signature?: string } } | undefined;
    const user = data?.userInfo;
    if (!user?.uniqueId) return null;
    return (user.signature ?? "").normalize("NFKC");
  } catch {
    return null;
  }
}

/**
 * The profile page's HTML as { link }, the "Website" field (null when the profile has none), or null when the page is
 * not a profile at all (a placeholder or error page), so an empty field is told apart from an unreadable page.
 */
export function parseProfileLink(html: string): { link: string | null } | null {
  const json = html.match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/)?.[1];
  if (!json) return null;
  try {
    const user = JSON.parse(json)?.__DEFAULT_SCOPE__?.["webapp.user-detail"]?.userInfo?.user as { uniqueId?: string; bioLink?: { link?: string } } | undefined;
    if (!user?.uniqueId) return null;
    const link = user.bioLink?.link;
    return { link: typeof link === "string" && link.trim() ? link.trim().normalize("NFKC") : null };
  } catch {
    return null;
  }
}

const BROWSER_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
// TikTok serves the full profile page (with the Website field) to a phone browser and only a placeholder to a desktop one.
const PHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

/** The profile page read as parseProfileLink does; null when it could not be read. */
async function readProfileLink(handle: string): Promise<{ link: string | null } | null> {
  try {
    const response = await fetch(`https://www.tiktok.com/@${handle}`, {
      headers: { "user-agent": PHONE_UA, "accept-language": "en-US,en;q=0.9" },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    return response.ok ? parseProfileLink(await response.text()) : null;
  } catch {
    return null;
  }
}

/**
 * Reads a TikTok profile. "not-found" is TikTok's own answer (HTTP 400 from the embed page); a profile page that cannot
 * be read leaves `linkRead` false, so the caller never takes an unreadable page for a missing link.
 */
export async function readTikTokBio(handle: string): Promise<BioRead> {
  try {
    const [response, link] = await Promise.all([
      fetch(`https://www.tiktok.com/embed/@${handle}`, {
        headers: { "user-agent": BROWSER_UA },
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      }),
      readProfileLink(handle),
    ]);
    if (response.status === 400 || response.status === 404) return { status: "not-found" };
    if (!response.ok) return { status: "unreachable" };
    const bio = parseEmbedBio(await response.text(), handle);
    return bio === null ? { status: "unreachable" } : { status: "ok", bio, link: link?.link ?? null, linkRead: link !== null };
  } catch {
    return { status: "unreachable" };
  }
}
