import { NextResponse } from "next/server";
import { collect } from "@/lib/tiktok-creator-daily";
import { creatorConfig } from "@/lib/tiktok-creator";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Called every few minutes by the database (pg_cron). Open on purpose: it takes no input, does only the day's own work,
// the database lets one run through at a time with a minute between runs, and it answers with a status alone.
export async function GET() {
  const config = creatorConfig();
  if (!config) return NextResponse.json({ status: "belum diatur" }, { status: 503 });
  try {
    const { pages } = await collect(config);
    return NextResponse.json({ ok: true, pages });
  } catch (error) {
    console.error("tiktok-produk", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
