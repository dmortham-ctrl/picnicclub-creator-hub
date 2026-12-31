import { fetchToken, unseal, type AppKeys } from "@/lib/tiktok-shop";
import { tokenColumns, type Supabase } from "@/lib/tiktok-shop-server";

export const CREATOR_TABLE = "tiktok_creator_connection";
export const CREATOR_STATE_COOKIE = "tts_creator_state";
export const CREATOR_COOKIE_PATH = "/api/superadmin/tiktok-creator";

// A working access token for the connected creator, refreshed when it is about to run out.
export async function creatorAccess(supabase: Supabase, config: AppKeys) {
  const { data: row, error } = await supabase.from(CREATOR_TABLE).select("tokens,access_expires_at").maybeSingle();
  if (error) throw new Error(error.message);
  if (!row) return null;
  const tokens = JSON.parse(unseal(row.tokens, config.appSecret)) as { access: string; refresh: string };
  if (Date.parse(row.access_expires_at) - Date.now() > 3_600_000) return tokens.access;
  const fresh = await fetchToken(config, { refreshToken: tokens.refresh });
  const saved = await supabase.from(CREATOR_TABLE).update(tokenColumns(config, fresh)).eq("id", true);
  if (saved.error) throw new Error(saved.error.message);
  return fresh.access_token;
}
