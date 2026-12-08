import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSupabase } from "@/lib/supabase-server";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { HANDLE_PATTERN } from "@/lib/creator-stats";
import { SALES_ACTOR, SALES_COLUMNS, SALES_MAX_USD, SALES_REFRESH_DAYS, SALES_VIDEOS, salesFigures } from "@/lib/creator-sales";

export const maxDuration = 300;

const bodySchema = z.object({ handle: z.string().regex(HANDLE_PATTERN) });
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  const supabase = await getServerSupabase();
  if (!supabase) return fail("Server belum siap.", 503);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("Silakan login dulu.", 401);
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) return fail("Hanya untuk admin.", 403);
  if (!rateLimit(`creator-sales:${clientIp(request)}`, 10, 60_000)) return fail("Terlalu cepat. Tunggu sebentar lalu coba lagi.", 429);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Username tidak valid.", 400);
  const { handle } = parsed.data;

  const known = await supabase.from("account_sales").select(SALES_COLUMNS).eq("handle", handle).maybeSingle();
  if (known.error) return fail("Gagal membaca data.", 500);
  if (known.data && Date.now() - new Date(known.data.fetched_at).getTime() < SALES_REFRESH_DAYS * 86_400_000) return NextResponse.json({ sales: known.data });

  let items: unknown[];
  try {
    const response = await fetch(`https://api.apify.com/v2/acts/${SALES_ACTOR}/run-sync-get-dataset-items?maxTotalChargeUsd=${SALES_MAX_USD}&timeout=240`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.APIFY_TOKEN ?? ""}`, "Content-Type": "application/json" },
      // A numeric creator ID from an earlier lookup avoids the paid username search.
      body: JSON.stringify({ creators: [known.data?.creator_id ?? `@${handle}`], country: "ID", period: "last30Day", sortBy: "revenue", maxResultsPerSource: SALES_VIDEOS }),
      signal: AbortSignal.timeout(260_000),
    });
    if (!response.ok) throw new Error(`Apify HTTP ${response.status}`);
    const body = await response.json();
    items = Array.isArray(body) ? body : [];
  } catch (error) {
    console.error("[creator-sales]", error);
    return fail("Gagal mengambil data. Coba lagi sebentar.", 502);
  }

  const result = salesFigures(items, handle);
  if (result.kind === "failed") return fail(result.reason, 502);
  const sales = { ...result.sales, creator_id: result.sales.creator_id ?? known.data?.creator_id ?? null, fetched_at: new Date().toISOString() };
  const { error } = await supabase.from("account_sales").upsert(sales);
  if (error) {
    console.error("[creator-sales] save", error.message);
    return fail("Data terambil, tapi gagal disimpan.", 500);
  }
  return NextResponse.json({ sales });
}
