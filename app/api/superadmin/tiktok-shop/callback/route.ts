import { NextResponse, type NextRequest } from "next/server";
import { fetchToken, shopConfig, shopGet } from "@/lib/tiktok-shop";
import { requireAdmin, STATE_COOKIE, TABLE, tokenColumns } from "@/lib/tiktok-shop-server";

// The "Redirect URL" of the app in TikTok Shop Partner Center.
export async function GET(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin.supabase) return admin.response;
  const back = (result: string) => {
    const response = NextResponse.redirect(new URL(`/superadmin/tiktok-shop?hasil=${result}`, request.url));
    response.cookies.delete({ name: STATE_COOKIE, path: "/api/superadmin/tiktok-shop" });
    return response;
  };

  const config = shopConfig();
  if (!config) return back("belum-diatur");
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  if (!code || code === "null") return back("ditolak");
  if (!state || state !== request.cookies.get(STATE_COOKIE)?.value) return back("kedaluwarsa");

  try {
    const token = await fetchToken(config, { authCode: code });
    if (token.user_type !== 0) return back("bukan-penjual");
    const data = (await shopGet(config, token.access_token, "/authorization/202309/shops")) as { shops?: { name: string; region: string; cipher: string }[] };
    const shop = data.shops?.find((item) => item.region === "ID") ?? data.shops?.[0];
    if (!shop) return back("tanpa-toko");
    const { error } = await admin.supabase.from(TABLE).upsert({ id: true, shop_name: shop.name, shop_region: shop.region, shop_cipher: shop.cipher, ...tokenColumns(config, token) });
    if (error) throw new Error(error.message);
    return back("tersambung");
  } catch (error) {
    console.error("[tiktok-shop/callback]", error instanceof Error ? error.message : "gagal");
    return back("gagal");
  }
}
