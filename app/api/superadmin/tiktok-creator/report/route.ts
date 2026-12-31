import { NextResponse, type NextRequest } from "next/server";
import { API_CATEGORIES } from "@/lib/tiktok-creator-categories";
import { fail, requireAdmin } from "@/lib/tiktok-shop-server";

// Recorded products of one category: ?category=<TikTok name>&days=0|7|30, plus how far today's job is.
export async function GET(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin.supabase) return admin.response;
  const category = request.nextUrl.searchParams.get("category") ?? "";
  const days = Number(request.nextUrl.searchParams.get("days") ?? "0");
  if (!API_CATEGORIES.some((item) => item.name === category) || ![0, 7, 30].includes(days)) return fail("Permintaan tidak lengkap.", 400);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const [report, jobs] = await Promise.all([
    admin.supabase.rpc("tiktok_api_report", { p_category: category, p_days: days }),
    admin.supabase.from("tiktok_api_job").select("category").eq("day", today).eq("done", true),
  ]);
  if (report.error || jobs.error) {
    console.error("[tiktok-creator/report]", (report.error ?? jobs.error)?.message);
    return fail("Gagal membaca data.", 500);
  }
  return NextResponse.json({ ...report.data, doneToday: jobs.data.length });
}
