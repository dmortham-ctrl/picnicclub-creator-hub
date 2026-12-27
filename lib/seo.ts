/**
 * A minisite with nothing to read yet stays out of search results: no bio and no link, or a page nobody has claimed
 * that only carries the one TikTok link it was created with. It is listed again as soon as its owner fills it in.
 */
export function isThinMinisite(profile: { bio?: string | null; owner_id?: string | null }, linkCount: number): boolean {
  if (profile.bio?.trim()) return false;
  return linkCount === 0 || (!profile.owner_id && linkCount === 1);
}
