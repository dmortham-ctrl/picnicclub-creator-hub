import { NextResponse } from "next/server";
import { creatorConfig } from "@/lib/tiktok-creator";
import { searchTopProducts, TEST_CATEGORY } from "@/lib/tiktok-creator-products";
import { creatorAccess } from "@/lib/tiktok-creator-server";
import { ShopApiError } from "@/lib/tiktok-shop";
import { fail, requireAdmin } from "@/lib/tiktok-shop-server";

export const maxDuration = 60;

// Test of one category. Nothing is saved.
export async function GET() {
  const admin = await requireAdmin();
  if (!admin.supabase) return admin.response;
  const config = creatorConfig();
  if (!config) return fail("Kunci aplikasi kreator belum diisi di Vercel.", 503);
  try {
    const accessToken = await creatorAccess(admin.supabase, config);
    if (!accessToken) return fail("Belum ada kreator yang tersambung.", 409);
    return NextResponse.json({ category: TEST_CATEGORY, products: await searchTopProducts(config, accessToken, TEST_CATEGORY.id) });
  } catch (error) {
    const message = error instanceof ShopApiError ? `TikTok: ${error.message} (kode ${error.code})` : "Gagal mengambil produk.";
    console.error("[tiktok-creator/products]", error instanceof Error ? error.message : "gagal");
    return fail(message, 502);
  }
}
