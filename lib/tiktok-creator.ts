// Creator authorization for the TikTok Shop Affiliate Creator APIs. It may use a different app than the shop
// connection, so it has its own keys. Docs: partner.tiktokshop.com/docv2 ("Affiliate API Solution Guide").
import type { AppKeys, TokenData } from "@/lib/tiktok-shop";

export const CREATOR_AUTHORIZE_URL = "https://shop.tiktok.com/alliance/creator/auth";
/** Needed to search the products of open collaborations. */
export const CREATOR_SEARCH_SCOPE = "creator.affiliate_collaboration.read";

const ENV_NAMES = ["TIKTOK_CREATOR_APP_KEY", "TIKTOK_CREATOR_APP_SECRET"] as const;

export function missingCreatorEnv(env: Record<string, string | undefined> = process.env): string[] {
  return ENV_NAMES.filter((name) => !env[name]?.trim());
}

export function creatorConfig(env: Record<string, string | undefined> = process.env): AppKeys | null {
  if (missingCreatorEnv(env).length) return null;
  return { appKey: env.TIKTOK_CREATOR_APP_KEY!.trim(), appSecret: env.TIKTOK_CREATOR_APP_SECRET!.trim() };
}

export function creatorAuthorizeUrl(appKey: string, state: string) {
  return `${CREATOR_AUTHORIZE_URL}?${new URLSearchParams({ app_key: appKey, state })}`;
}

/** Why a token cannot be used as the creator connection, or null when it can. */
export function creatorTokenProblem(token: TokenData): "bukan-kreator" | "izin-kurang" | null {
  if (token.user_type !== 1) return "bukan-kreator";
  if (!token.granted_scopes?.includes(CREATOR_SEARCH_SCOPE)) return "izin-kurang";
  return null;
}
