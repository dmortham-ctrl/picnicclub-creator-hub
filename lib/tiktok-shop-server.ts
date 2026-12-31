// Admin gate and the stored shop connection for the TikTok Shop test routes.
import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase-server";
import { fetchToken, seal, unseal, type AppKeys, type ShopConfig, type TokenData } from "@/lib/tiktok-shop";

export const TABLE = "tiktok_shop_connection";
export const STATE_COOKIE = "tts_state";
export const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function requireAdmin() {
  const supabase = await getServerSupabase();
  if (!supabase) return { response: fail("Server belum siap.", 503) };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { response: fail("Silakan login dulu.", 401) };
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) return { response: fail("Hanya untuk admin.", 403) };
  return { supabase };
}

export type Supabase = NonNullable<Awaited<ReturnType<typeof getServerSupabase>>>;

export function tokenColumns(config: AppKeys, data: TokenData) {
  return {
    tokens: seal(JSON.stringify({ access: data.access_token, refresh: data.refresh_token }), config.appSecret),
    access_expires_at: new Date(data.access_token_expire_in * 1000).toISOString(),
    refresh_expires_at: new Date(data.refresh_token_expire_in * 1000).toISOString(),
    updated_at: new Date().toISOString(),
  };
}

// A working access token for the connected shop, refreshed when it is about to run out.
export async function shopAccess(supabase: Supabase, config: ShopConfig) {
  const { data: row, error } = await supabase.from(TABLE).select("shop_cipher,tokens,access_expires_at").maybeSingle();
  if (error) throw new Error(error.message);
  if (!row) return null;
  const tokens = JSON.parse(unseal(row.tokens, config.appSecret)) as { access: string; refresh: string };
  if (Date.parse(row.access_expires_at) - Date.now() > 3_600_000) return { accessToken: tokens.access, shopCipher: row.shop_cipher as string };
  const fresh = await fetchToken(config, { refreshToken: tokens.refresh });
  const saved = await supabase.from(TABLE).update(tokenColumns(config, fresh)).eq("id", true);
  if (saved.error) throw new Error(saved.error.message);
  return { accessToken: fresh.access_token, shopCipher: row.shop_cipher as string };
}
