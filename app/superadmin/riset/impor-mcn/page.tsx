"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { parseMcn, type McnItem } from "@/lib/riset-mcn";
import { useResearch } from "../research-context";

/** The only page allowed to hand rows to this screen. */
const DASHBOARD_ORIGIN = "https://partner.tiktokshop.com";
const CHUNK = 200;

type Kept = { external_id: string; rating: number | null; review_count: number | null; original_price_idr: number | null; launch_date: string | null };

/**
 * Receives the rankings collected on the MCN dashboard (scripts/tiktok-mcn-collect.js opens this page and posts the
 * rows to it). Nothing is written until the admin presses the button.
 */
export default function ImportMcnPage() {
  const { userId, campaigns, reload } = useResearch();
  const [items, setItems] = useState<McnItem[]>([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.origin !== DASHBOARD_ORIGIN || event.data?.type !== "picnic-mcn-products" || !Array.isArray(event.data.items)) return;
      setItems(event.data.items as McnItem[]);
    }
    window.addEventListener("message", receive);
    (window.opener as Window | null)?.postMessage({ type: "picnic-mcn-ready" }, DASHBOARD_ORIGIN);
    return () => window.removeEventListener("message", receive);
  }, []);

  const parsed = items.length ? parseMcn(items, { usdToIdr: 16_000, campaigns }) : null;

  async function save() {
    if (!supabase || !userId || !parsed) return;
    setBusy(true);
    setNote(`Menyimpan ${parsed.rows.length} produk...`);
    try {
      let saved = 0;
      for (let i = 0; i < parsed.rows.length; i += CHUNK) {
        const chunk = parsed.rows.slice(i, i + CHUNK);
        // The dashboard has no rating or launch date: keep what an earlier source already told us.
        const known = await supabase
          .from("research_products")
          .select("external_id,rating,review_count,original_price_idr,launch_date")
          .eq("platform", "tiktok")
          .in("external_id", chunk.map((row) => row.external_id));
        if (known.error) throw new Error(known.error.message);
        const kept = new Map((known.data as Kept[]).map((row) => [row.external_id, row]));
        const rows = chunk.map((row) => {
          const old = kept.get(row.external_id);
          return old ? { ...row, rating: old.rating, review_count: old.review_count, original_price_idr: old.original_price_idr, launch_date: old.launch_date } : row;
        });
        const { error } = await supabase.from("research_products").upsert(rows, { onConflict: "platform,external_id" });
        if (error) throw new Error(error.message);
        saved += rows.length;
      }
      await supabase.rpc("research_refresh_competition");
      await supabase.from("research_imports").insert({
        created_by: userId,
        source: "tiktok-partner-center",
        platform: "tiktok",
        period: "last30Day",
        rows_in: items.length,
        rows_saved: saved,
        note: "peringkat dari dashboard MCN",
      });
      await reload();
      setItems([]);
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
      {parsed ? (
        <>
          <p className="th-muted">
            Diterima {items.length} baris peringkat, menjadi {parsed.rows.length} produk
            {parsed.skipped ? ` (${parsed.skipped} baris dilewati)` : ""}.
          </p>
          <button type="button" className="th-btn" disabled={busy} onClick={save}>
            {busy ? "Menyimpan..." : `Simpan ${parsed.rows.length} produk`}
          </button>
        </>
      ) : (
        <p className="th-muted">Menunggu data dari TikTok Shop Partner Center. Halaman ini diisi oleh pengambil data dari dashboard.</p>
      )}
      {note && <p className="th-note" role="status">{note}</p>}
      <p><Link href="/superadmin/riset" className="th-link">Kembali ke dashboard →</Link></p>
    </section>
  );
}
