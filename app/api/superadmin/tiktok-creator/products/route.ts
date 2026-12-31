import { NextResponse, type NextRequest } from "next/server";
import { creatorConfig } from "@/lib/tiktok-creator";
import { searchPage } from "@/lib/tiktok-creator-products";
import { creatorAccess } from "@/lib/tiktok-creator-server";
import { ShopApiError } from "@/lib/tiktok-shop";
import { fail, requireAdmin } from "@/lib/tiktok-shop-server";

export const maxDuration = 60;

// One page of a category (?category=<id>&page=<token>) or of a keyword (?keyword=). Nothing is saved.
export async function GET(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin.supabase) return admin.response;
  const config = creatorConfig();
  if (!config) return fail("Kunci aplikasi kreator belum diisi di Vercel.", 503);
  const query = request.nextUrl.searchParams;
  const categoryId = query.get("category") ?? "";
  const keyword = query.get("keyword")?.trim() ?? "";
  if (!/^\d{1,20}$/.test(categoryId) && (!keyword || keyword.length > 60)) return fail("Permintaan tidak lengkap.", 400);
  try {
    const accessToken = await creatorAccess(admin.supabase, config);
    if (!accessToken) return fail("Belum ada kreator yang tersambung.", 409);
    return NextResponse.json(await searchPage(config, accessToken, categoryId ? { categoryId } : { keyword }, query.get("page") ?? ""));
  } catch (error) {
    const message = error instanceof ShopApiError ? `TikTok: ${error.message} (kode ${error.code})` : "Gagal mengambil produk.";
    console.error("[tiktok-creator/products]", error instanceof Error ? error.message : "gagal");
    // 429 tells the page to wait and try again.
    return fail(message, error instanceof ShopApiError && (error.code === 36009002 || error.code === 429) ? 429 : 502);
  }
}
