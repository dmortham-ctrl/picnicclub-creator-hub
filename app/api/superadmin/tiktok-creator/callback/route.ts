import { NextResponse, type NextRequest } from "next/server";
import { creatorConfig, creatorTokenProblem } from "@/lib/tiktok-creator";
import { CREATOR_COOKIE_PATH, CREATOR_STATE_COOKIE, CREATOR_TABLE } from "@/lib/tiktok-creator-server";
import { fetchToken, SHOP_STATE_PREFIX } from "@/lib/tiktok-shop";
import { requireAdmin, tokenColumns } from "@/lib/tiktok-shop-server";

// The "Redirect URL" of the creator app in TikTok Shop Partner Center.
export async function GET(request: NextRequest) {
  // The shop connection can share this app; its own callback checks the state and the admin.
  if (request.nextUrl.searchParams.get("state")?.startsWith(SHOP_STATE_PREFIX)) {
    return NextResponse.redirect(new URL(`/api/superadmin/tiktok-shop/callback${request.nextUrl.search}`, request.url));
  }
  const admin = await requireAdmin();
  if (!admin.supabase) return admin.response;
  const back = (result: string) => {
    const response = NextResponse.redirect(new URL(`/superadmin/tiktok-shop?kreator=${result}`, request.url));
    response.cookies.delete({ name: CREATOR_STATE_COOKIE, path: CREATOR_COOKIE_PATH });
    return response;
  };

  const config = creatorConfig();
  if (!config) return back("belum-diatur");
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  if (!code || code === "null") return back("ditolak");
  if (!state || state !== request.cookies.get(CREATOR_STATE_COOKIE)?.value) return back("kedaluwarsa");

  try {
    const token = await fetchToken(config, { authCode: code });
    const problem = creatorTokenProblem(token);
    if (problem) return back(problem);
    const { error } = await admin.supabase.from(CREATOR_TABLE).upsert({ id: true, account_name: token.seller_name ?? null, scopes: token.granted_scopes, ...tokenColumns(config, token) });
    if (error) throw new Error(error.message);
    return back("tersambung");
  } catch (error) {
    console.error("[tiktok-creator/callback]", error instanceof Error ? error.message : "gagal");
    return back("gagal");
  }
}
