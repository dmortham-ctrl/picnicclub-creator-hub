"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { KEYWORD_ORIGIN, parseKeywords, type KeywordItem } from "@/lib/riset-trending";
import { parseMarket, type MarketItem } from "@/lib/riset-market";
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
  const [keywordItems, setKeywordItems] = useState<KeywordItem[] | null>(null);
  const [marketItems, setMarketItems] = useState<MarketItem[] | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.origin === KEYWORD_ORIGIN && event.data?.type === "picnic-keywords" && Array.isArray(event.data.items)) {
        setKeywordItems(event.data.items as KeywordItem[]);
        return;
      }
      const platform = DASHBOARDS[event.origin];
      if (platform === "tiktok" && event.data?.type === "picnic-market-products" && Array.isArray(event.data.items)) {
        setMarketItems(event.data.items as MarketItem[]);
        return;
      }
      if (!platform || event.data?.type !== "picnic-mcn-products" || !Array.isArray(event.data.items)) return;
      setDelivery({ platform, items: event.data.items });
    }
    window.addEventListener("message", receive);
    // Which dashboard opened us is unknown here; the browser drops the message meant for the other one.
    for (const origin of [...Object.keys(DASHBOARDS), KEYWORD_ORIGIN]) (window.opener as Window | null)?.postMessage({ type: "picnic-mcn-ready" }, origin);
    return () => window.removeEventListener("message", receive);
  }, []);

  const keywords = keywordItems ? parseKeywords(keywordItems) : null;
  const market = marketItems ? parseMarket(marketItems) : null;

  async function saveMarket() {
    if (!supabase || !market) return;
    setBusy(true);
    setNote(`Menyimpan ${market.rows.length} produk...`);
    const { data, error } = await supabase.rpc("research_replace_market", { p_rows: market.rows });
    setBusy(false);
    if (error) return setNote(`Gagal menyimpan: ${error.message}`);
    setMarketItems(null);
    setNote(`Selesai: ${data} produk tersimpan.`);
  }

  async function saveKeywords() {
    if (!supabase || !keywords) return;
    setBusy(true);
    setNote(`Menyimpan ${keywords.rows.length} kata kunci...`);
    const { data, error } = await supabase.rpc("research_replace_keywords", { p_rows: keywords.rows });
    setBusy(false);
    if (error) return setNote(`Gagal menyimpan: ${error.message}`);
    setKeywordItems(null);
    setNote(`Selesai: ${data} kata kunci tersimpan.`);
  }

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
      ) : !keywords && !market && (
        <p className="th-muted">Menunggu data dari dashboard MCN TikTok Shop, Product Marketplace, Shopee, atau kata kunci trending Seller Center. Halaman ini diisi oleh pengambil data.</p>
      )}
      {market && marketItems && (
        <>
          <p className="th-muted">
            Diterima {marketItems.length} produk dari Product Marketplace, menjadi {market.rows.length} produk di {new Set(market.rows.map((row) => row.category)).size} kategori
            {market.skipped ? ` (${market.skipped} dilewati)` : ""}. Daftar yang lama diganti seluruhnya.
          </p>
          <button type="button" className="th-btn" disabled={busy} onClick={saveMarket}>
            {busy ? "Menyimpan..." : `Simpan ${market.rows.length} produk`}
          </button>
        </>
      )}
      {keywords && keywordItems && (
        <>
          <p className="th-muted">
            Diterima {keywordItems.length} kata kunci trending dari Seller Center, menjadi {keywords.rows.length} kata kunci
            {keywords.skipped ? ` (${keywords.skipped} baris dilewati)` : ""}. Daftar yang lama diganti seluruhnya.
          </p>
          <button type="button" className="th-btn" disabled={busy} onClick={saveKeywords}>
            {busy ? "Menyimpan..." : `Simpan ${keywords.rows.length} kata kunci`}
          </button>
        </>
      )}
      {note && <p className="th-note" role="status">{note}</p>}
      <p><Link href="/userpanel/riset" className="th-link">Kembali ke dashboard →</Link></p>
    </section>
  );
}
