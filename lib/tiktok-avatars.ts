// Profile photos from TikTok's public profile embed: the best seller API names the creators but gives no photo.
// The addresses expire after about two days, so they are read again with each day's list.
import type { TopCreator } from "@/lib/tiktok-top-lists";

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const AT_ONCE = 10;
/** For all photos together, so the list itself is always saved in time. */
const TIME_MS = 12_000;

/** The https photo address in an embed page; "" when there is none. */
export function parseAvatar(html: string): string {
  const value = html.match(/"avatarThumbUrl":("(?:[^"\\]|\\.)*")/)?.[1];
  try {
    const url = value ? (JSON.parse(value) as string) : "";
    return /^https:\/\/[^/]+\.tiktokcdn(-[a-z]+)?\.com\//.test(url) ? url : "";
  } catch {
    return "";
  }
}

/** The creators with their photo; one that cannot be read in time stays without. */
export async function withAvatars(creators: TopCreator[]): Promise<TopCreator[]> {
  const signal = AbortSignal.timeout(TIME_MS);
  const result = creators.map((creator) => ({ ...creator, avatar: "" }));
  const queue = result.filter((creator) => creator.username);
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let creator = queue.shift(); creator && !signal.aborted; creator = queue.shift()) {
        try {
          const response = await fetch(`https://www.tiktok.com/embed/@${creator.username}`, { headers: { "user-agent": UA }, cache: "no-store", signal });
          if (response.ok) creator.avatar = parseAvatar(await response.text());
        } catch {
          // No photo for this one.
        }
      }
    }),
  );
  return result;
}
