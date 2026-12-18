/**
 * Riset Produk is open to members who show their Picnic Club page in their TikTok bio. The server reads the bio from
 * TikTok's profile-embed page (the same page lib/tiktok.ts uses) and looks for picnicclub.id/username (or the older picnicclub.id/@username) in its text.
 * The clickable "Website" field of a profile is not part of that page, so the address has to be in the bio text.
 */

/** How long one successful check keeps the access open; a visit in the last week of it checks again. */
export const ACCESS_DAYS = 14;
export const ACCESS_RECHECK_DAYS = 7;

/** A TikTok username from "@name", "name" or a profile link. Null when it cannot be one. */
export function parseTikTokHandle(input: string): string | null {
  const text = input.trim();
  const fromLink = text.match(/tiktok\.com\/@([A-Za-z0-9._]{1,24})/i)?.[1];
  const raw = (fromLink ?? text.replace(/^@/, "")).toLowerCase().replace(/\.+$/, "");
  return /^[a-z0-9._]{2,24}$/.test(raw) && !/^\.|\.\./.test(raw) ? raw : null;
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Whether the bio text carries picnicclub.id/username; the @ some members already wrote is accepted too, and a trailing full stop is fine. */
export function bioHasLink(bio: string, usernames: string[]): boolean {
  const text = bio.toLowerCase();
  return usernames.some((username) => {
    const name = username.trim().toLowerCase();
    if (!name) return false;
    return new RegExp(`(?:^|[^a-z0-9.-])(?:https?://)?(?:www\\.)?picnicclub\\.id/@?${escape(name)}(?![a-z0-9_-])(?!\\.[a-z0-9])`).test(text);
  });
}

export type BioRead = { status: "ok"; bio: string } | { status: "not-found" } | { status: "unreachable" };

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

/** Reads a TikTok bio. "not-found" is TikTok's own answer (HTTP 400); anything else that goes wrong is "unreachable". */
export async function readTikTokBio(handle: string): Promise<BioRead> {
  try {
    const response = await fetch(`https://www.tiktok.com/embed/@${handle}`, {
      headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36" },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 400 || response.status === 404) return { status: "not-found" };
    if (!response.ok) return { status: "unreachable" };
    const bio = parseEmbedBio(await response.text(), handle);
    return bio === null ? { status: "unreachable" } : { status: "ok", bio };
  } catch {
    return { status: "unreachable" };
  }
}
