import { NextResponse, type NextRequest } from "next/server";
import { shopConfig, shopGet, ShopApiError } from "@/lib/tiktok-shop";
import { fail, requireAdmin, shopAccess } from "@/lib/tiktok-shop-server";
import { buildRequest, dateFromError, jakartaDay, reportQuery } from "@/lib/tiktok-shop-reports";

export async function GET(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin.supabase) return admin.response;
  const config = shopConfig();
  if (!config) return fail("Kunci aplikasi TikTok Shop belum diisi di Vercel.", 503);
  const parsed = reportQuery.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return fail("Pilihan laporan tidak valid.", 400);
  const query = parsed.data;
  if (query.report === "keywords" && !query.category) return fail("Pilih kategori dulu.", 400);

  try {
    const access = await shopAccess(admin.supabase, config);
    if (!access) return fail("Toko belum disambungkan.", 409);
    const { path, params } = buildRequest(query, jakartaDay());
    const get = (extra: Record<string, string> = {}) => shopGet(config, access.accessToken, path, { ...params, ...extra, shop_cipher: access.shopCipher });

    let used = params;
    let data: unknown;
    try {
      data = await get();
    } catch (error) {
      const newest = error instanceof ShopApiError && params.date ? dateFromError(error.message, params.date) : null;
      if (!newest) throw error;
      used = { ...params, date: newest };
      data = await get({ date: newest });
    }
    // The shop report gets a second call for the day-by-day table.
    const daily = query.report === "shop" ? await get({ granularity: "1D" }) : undefined;
    return NextResponse.json({ data, daily, params: used });
  } catch (error) {
    console.error("[tiktok-shop/report]", query.report, error instanceof Error ? error.message : "gagal");
    if (error instanceof ShopApiError) return fail(`TikTok: ${error.message} (kode ${error.code})`, 502);
    return fail("Gagal mengambil data.", 500);
  }
}
