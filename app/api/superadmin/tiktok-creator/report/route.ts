import { NextResponse, type NextRequest } from "next/server";
import { API_CATEGORIES, RANKED_CATEGORIES } from "@/lib/tiktok-creator-categories";
import { fail, requireAdmin } from "@/lib/tiktok-shop-server";

// One category: ?category=<TikTok name>&slot=total (our daily record) | 7D | 30D (TikTok's ranking).
export async function GET(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin.supabase) return admin.response;
  const category = request.nextUrl.searchParams.get("category") ?? "";
  const slot = request.nextUrl.searchParams.get("slot") ?? "";
  const categories = slot === "total" ? API_CATEGORIES : RANKED_CATEGORIES;
  if (!categories.some((item) => item.name === category) || !["total", "7D", "30D"].includes(slot)) return fail("Permintaan tidak lengkap.", 400);
  const { data, error } =
    slot === "total"
      ? await admin.supabase.rpc("tiktok_api_report", { p_category: category, p_days: 0 })
      : await admin.supabase.rpc("tiktok_bestseller_report", { p_slot: slot, p_category: category });
  if (error) {
    console.error("[tiktok-creator/report]", error.message);
    return fail("Gagal membaca data.", 500);
  }
  return NextResponse.json({ until: slot === "total" ? data.day : data.until, products: data.products });
}
