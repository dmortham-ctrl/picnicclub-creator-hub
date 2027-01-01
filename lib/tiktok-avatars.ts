// Profile photos from TikTok's public profile embed: the best seller API names the creators but gives no photo.
// The addresses expire after about two days, so they are read again with each day's list.
import type { TopCreator } from "@/lib/tiktok-top-lists";

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const AT_ONCE = 10;
const TRIES = 8;
/** For all photos together, so the list itself is always saved in time. */
const TIME_MS = 12_000;

/** The https photo address in an embed page; "" when there is none. */
export function parseAvatar(html: string): string {
  const value = html.match(/"avatarThumbUrl":("(?:[^"\\]|\\.)*")/)?.[1];
  try {
    const url = value ? (JSON.parse(value) as string) : "";
    return url.startsWith("https://") ? url : "";
  } catch {
    return "";
  }
}

/** The creators with their photo; one that cannot be read in time stays without. */
export async function withAvatars(creators: TopCreator[]): Promise<TopCreator[]> {
  const signal = AbortSignal.timeout(TIME_MS);
  const result = creators.map((creator) => ({ ...creator, avatar: "" }));
  const queue = result.filter((creator) => creator.username).map((creator) => ({ creator, tries: 0 }));
  const failures: Record<string, number> = {};
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let job = queue.shift(); job && !signal.aborted; job = queue.shift()) {
        let reason: string;
        try {
          const response = await fetch(`https://www.tiktok.com/embed/@${job.creator.username}`, { headers: { "user-agent": UA }, cache: "no-store", signal });
          const html = await response.text();
          job.creator.avatar = response.ok ? parseAvatar(html) : "";
          reason = `${response.status}, ${Math.round(html.length / 1000)} kB`;
        } catch (error) {
          reason = error instanceof Error ? error.name : "error";
        }
        if (job.creator.avatar) continue;
        failures[reason] = (failures[reason] ?? 0) + 1;
        // TikTok now and then answers without the profile; the same question again usually works.
        if (job.tries < TRIES - 1) queue.push({ creator: job.creator, tries: job.tries + 1 });
      }
    }),
  );
  const missing = result.filter((creator) => creator.username && !creator.avatar).length;
  if (missing) console.warn("tiktok-avatars", `${missing} without a photo`, JSON.stringify(failures));
  return result;
}
