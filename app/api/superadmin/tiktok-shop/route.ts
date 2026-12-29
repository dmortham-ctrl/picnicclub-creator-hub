import { NextResponse } from "next/server";
import { missingEnv } from "@/lib/tiktok-shop";
import { fail, requireAdmin, TABLE } from "@/lib/tiktok-shop-server";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin.supabase) return admin.response;
  const { data, error } = await admin.supabase.from(TABLE).select("shop_name,shop_region,access_expires_at,refresh_expires_at,updated_at").maybeSingle();
  if (error) return fail("Gagal membaca sambungan toko.", 500);
  return NextResponse.json({ missing: missingEnv(), connection: data });
}

export async function DELETE() {
  const admin = await requireAdmin();
  if (!admin.supabase) return admin.response;
  const { error } = await admin.supabase.from(TABLE).delete().eq("id", true);
  if (error) return fail("Gagal memutus sambungan.", 500);
  return NextResponse.json({ ok: true });
}
