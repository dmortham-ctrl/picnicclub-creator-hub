import { NextResponse, type NextRequest } from "next/server";
import { parseImport, withSalesDelta, type Platform, type PriorSales } from "@/lib/research";
import { db, fetchDataset, jobInfo, logRun, safeEqual, secret, webhookKey } from "@/lib/riset-pipeline";

// Apify calls this when a run ends. Public URL, guarded by `key` (derived from CRON_SECRET).
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Hook = { eventType?: string; resource?: { id?: string; defaultDatasetId?: string; status?: string } };

export async function POST(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  if (!secret() || !safeEqual(params.get("key") ?? "", webhookKey())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const platform = params.get("p") === "shopee" ? "shopee" : params.get("p") === "tiktok" ? "tiktok" : null;
  if (!platform) return NextResponse.json({ error: "bad platform" }, { status: 400 });
  const keyword = params.get("kw") ?? "";
  const source = `apify/${platform}`;

  const hook = (await request.json().catch(() => null)) as Hook | null;
  const datasetId = hook?.resource?.defaultDatasetId;
  if (hook?.eventType !== "ACTOR.RUN.SUCCEEDED" || !datasetId) {
    await logRun(source, platform, `Scrape "${keyword}" tidak selesai (${hook?.resource?.status ?? hook?.eventType ?? "tanpa status"})`);
    return NextResponse.json({ ok: false });
  }

  try {
    const items = await fetchDataset(datasetId);
    const info = await jobInfo();
    const ctx = { usdToIdr: 16_000, campaigns: info.campaigns };
    const parsed = parseImport(JSON.stringify(items), ctx);
    if (parsed.rows.length === 0) {
      await logRun(source, platform, `"${keyword}": tidak ada produk yang terbaca (${items.length} baris)`);
      return NextResponse.json({ ok: true, saved: 0 });
    }

    let rows = parsed.rows;
    if (platform === "tiktok") {
      // Lifetime totals only: turn two scrapes apart into a monthly rate and growth.
      const { data } = await db().rpc("research_prior", { p_secret: secret(), p_platform: platform as Platform, p_ids: rows.map((row) => row.external_id) });
      const prior = new Map((data as (PriorSales & { external_id: string })[] | null ?? []).map((row) => [row.external_id, row]));
      rows = rows.map((row) => withSalesDelta(row, prior.get(row.external_id), ctx));
    }

    const { data: saved, error } = await db().rpc("research_ingest", {
      p_secret: secret(),
      p_rows: rows,
      p_source: source,
      p_platform: platform,
      p_note: `kata kunci "${keyword}"`,
    });
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true, saved });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await logRun(source, platform, `Gagal menyimpan "${keyword}": ${message}`).catch(() => undefined);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
