import { NextResponse } from "next/server";
import { missingCreatorEnv } from "@/lib/tiktok-creator";
import { CREATOR_TABLE } from "@/lib/tiktok-creator-server";
import { fail, requireAdmin } from "@/lib/tiktok-shop-server";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin.supabase) return admin.response;
  const { data, error } = await admin.supabase.from(CREATOR_TABLE).select("account_name,refresh_expires_at,updated_at").maybeSingle();
  if (error) return fail("Gagal membaca sambungan kreator.", 500);
  return NextResponse.json({ missing: missingCreatorEnv(), connection: data });
}

export async function DELETE() {
  const admin = await requireAdmin();
  if (!admin.supabase) return admin.response;
  const { error } = await admin.supabase.from(CREATOR_TABLE).delete().eq("id", true);
  if (error) return fail("Gagal memutus sambungan.", 500);
  return NextResponse.json({ ok: true });
}
