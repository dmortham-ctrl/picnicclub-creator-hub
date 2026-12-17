"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { parseMcn, parseShopee, mcnPlatform, type McnItem, type McnPlatform, type ShopeeItem } from "@/lib/riset-mcn";
import { useResearch } from "../research-context";

/** The only pages allowed to hand rows to this screen. */
const DASHBOARDS: Record<string, McnPlatform> = {
  "https://partner.tiktokshop.com": "tiktok",
  "https://mcn.affiliate.shopee.co.id": "shopee",
};
const CHUNK = 200;

type Kept = { external_id: string; rating: number | null; review_count: number | null; original_price_idr: number | null; launch_date: string | null };
type Delivery = { platform: McnPlatform; items: unknown[] };

/**
 * Receives the rankings collected on an MCN dashboard (scripts/*-mcn-collect.js open this page and post the rows to
 * it). Nothing is written until the admin presses the button.
 */
export default function ImportMcnPage() {
  const { userId, campaigns, reload } = useResearch();
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    function receive(event: MessageEvent) {
      const platform = DASHBOARDS[event.origin];
      if (!platform || event.data?.type !== "picnic-mcn-products" || !Array.isArray(event.data.items)) return;
      setDelivery({ platform, items: event.data.items });
    }
    window.addEventListener("message", receive);
    // Which dashboard opened us is unknown here; the browser drops the message meant for the other one.
    for (const origin of Object.keys(DASHBOARDS)) (window.opener as Window | null)?.postMessage({ type: "picnic-mcn-ready" }, origin);
    return () => window.removeEventListener("message", receive);
  }, []);

  const context = { usdToIdr: 16_000, campaigns };
  const parsed = !delivery ? null : delivery.platform === "shopee" ? parseShopee(delivery.items as ShopeeItem[], context) : parseMcn(delivery.items as McnItem[], context);
  const platform = mcnPlatform(delivery?.platform ?? "tiktok");

  async function save() {
    if (!supabase || !userId || !parsed || !delivery) return;
    setBusy(true);
    setNote(`Menyimpan ${parsed.rows.length} produk...`);
    try {
      let saved = 0;
      for (let i = 0; i < parsed.rows.length; i += CHUNK) {
        const chunk = parsed.rows.slice(i, i + CHUNK);
        // Keep what an earlier source already told us and this dashboard does not.
        const known = await supabase
          .from("research_products")
          .select("external_id,rating,review_count,original_price_idr,launch_date")
          .eq("platform", platform.key)
          .in("external_id", chunk.map((row) => row.external_id));
        if (known.error) throw new Error(known.error.message);
        const kept = new Map((known.data as Kept[]).map((row) => [row.external_id, row]));
        const rows = chunk.map((row) => {
          const old = kept.get(row.external_id);
          return old
            ? { ...row, rating: row.rating ?? old.rating, review_count: row.review_count ?? old.review_count, original_price_idr: old.original_price_idr, launch_date: old.launch_date }
            : row;
        });
        const { error } = await supabase.from("research_products").upsert(rows, { onConflict: "platform,external_id" });
        if (error) throw new Error(error.message);
        saved += rows.length;
      }
      await supabase.rpc("research_refresh_competition");
      await supabase.from("research_imports").insert({
        created_by: userId,
        source: platform.source,
        platform: platform.key,
        period: "last30Day",
        rows_in: delivery.items.length,
        rows_saved: saved,
        note: `peringkat dari dashboard MCN ${platform.label}`,
      });
      await reload();
      setDelivery(null);
      setNote(`Selesai: ${saved} produk tersimpan.`);
    } catch (error) {
      setNote(`Gagal menyimpan: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="th-card">
      <h3>Impor dari dashboard MCN</h3>
      {parsed && delivery ? (
        <>
          <p className="th-muted">
            Diterima {delivery.items.length} baris peringkat {platform.label}, menjadi {parsed.rows.length} produk
            {parsed.skipped ? ` (${parsed.skipped} baris dilewati)` : ""}.
          </p>
          <button type="button" className="th-btn" disabled={busy} onClick={save}>
            {busy ? "Menyimpan..." : `Simpan ${parsed.rows.length} produk`}
          </button>
        </>
      ) : (
        <p className="th-muted">Menunggu data dari dashboard MCN TikTok Shop atau Shopee. Halaman ini diisi oleh pengambil data dari dashboard.</p>
      )}
      {note && <p className="th-note" role="status">{note}</p>}
      <p><Link href="/superadmin/riset" className="th-link">Kembali ke dashboard →</Link></p>
    </section>
  );
}
