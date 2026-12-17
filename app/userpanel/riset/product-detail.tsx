"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useResearch, type Product } from "./research-context";
import { ProductButton } from "./product-card";
import { mcnPlatform, SHOPEE_CHANNELS, listKey } from "@/lib/riset-mcn";
import { commissionPerSale, commissionText, leafCategory, platformName, rupiah, rupiahShort, salesOf, timeAgo } from "./format";

type Snapshot = { scraped_at: string; price_idr: number | null; sold_period: number | null; revenue_month_est_idr: number | null };

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return <p className="th-muted">Grafik muncul setelah produk ini diimpor dua kali atau lebih.</p>;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const points = values.map((value, i) => `${(i / (values.length - 1)) * 280 + 4},${56 - ((value - min) / span) * 48}`).join(" ");
  return (
    <svg viewBox="0 0 288 60" className="th-spark" role="img" aria-label="Tren penjualan">
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function ProductDetail({ product, saved, onSave, onClose }: { product: Product; saved: boolean; onSave: (p: Product) => void; onClose: () => void }) {
  const [history, setHistory] = useState<Snapshot[] | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    supabase
      .from("research_snapshots")
      .select("scraped_at,price_idr,sold_period,revenue_month_est_idr")
      .eq("product_id", product.id)
      .order("scraped_at", { ascending: true })
      .limit(60)
      .then(({ data }) => alive && setHistory((data as Snapshot[]) ?? []));
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      alive = false;
      window.removeEventListener("keydown", onKey);
    };
  }, [product.id, onClose]);

  const { isAdmin } = useResearch();
  const sales = salesOf(product);
  const { tabs, commission, perSale } = mcnPlatform(product.platform);
  const series = (history ?? []).map((row) => (sales.monthly ? row.revenue_month_est_idr : row.sold_period)).filter((value): value is number => value !== null);
  // Every ranking the product is in: each tab, then (Shopee) each platform of that tab.
  const rankings = tabs.flatMap((tab) =>
    (product.platform === "shopee" ? SHOPEE_CHANNELS : SHOPEE_CHANNELS.slice(0, 1)).flatMap((channel) =>
      Object.entries(product.lists?.[listKey(tab.key, channel.key)]?.ranks ?? {}).map(([name, rank]) => `#${rank} ${tab.label} (${channel.key ? `${channel.label}, ` : ""}${name.replace("/", " › ")})`),
    ),
  );

  return (
    <div className="th-modal" role="dialog" aria-modal="true" aria-label={product.title} onClick={(event) => event.target === event.currentTarget && onClose()}>
      <div className="th-modal-card">
        <button type="button" className="th-modal-x" onClick={onClose} aria-label="Tutup detail">×</button>
        <div className="th-modal-head">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {product.image_url ? <img src={product.image_url} alt="" referrerPolicy="no-referrer" /> : <span className="th-noimg">Tanpa gambar</span>}
          <div>
            <p className="th-eyebrow">{platformName(product.platform)}{leafCategory(product.category) ? ` · ${leafCategory(product.category)}` : ""}</p>
            <h2>{product.title}</h2>
          </div>
        </div>
        <dl className="th-detail-grid">
          <div><dt>Harga</dt><dd>{rupiah(product.price_idr)}</dd></div>
          <div><dt>{commission}</dt><dd>{commissionText(product)}</dd></div>
          <div><dt>{perSale}</dt><dd>{rupiah(commissionPerSale(product))}</dd></div>
          {tabs.map((tab) => (
            <div key={tab.key}><dt>{tab.metric}</dt><dd>{product.lists?.[tab.key]?.value ?? "–"}</dd></div>
          ))}
          <div><dt>Omzet per bulan (est)</dt><dd>{rupiahShort(sales.monthly ? sales.revenue : null)}</dd></div>
          <div><dt>Toko</dt><dd>{product.shop_name ?? "–"}</dd></div>
        </dl>
        {rankings.length > 0 && <p className="th-muted">Peringkat: {rankings.join(" · ")}</p>}
        <h3 className="th-h3">{sales.monthly ? "Tren omzet" : "Tren terjual total"}</h3>
        {history === null ? <p className="th-muted">Memuat riwayat...</p> : <Sparkline values={series} />}
        <p className="th-muted">Terakhir diambil {timeAgo(product.last_scraped_at)} · sumber {product.source}</p>
        <div className="th-modal-actions">
          {product.product_url && <ProductButton url={product.product_url} title={product.title} />}
          <button type="button" className={`th-btn-o${saved ? " on" : ""}`} aria-pressed={saved} onClick={() => onSave(product)}>{saved ? "Tersimpan" : "Simpan ke watchlist"}</button>
          {isAdmin && <Link className="th-btn-o" href={`/userpanel/riset/konten?produk=${product.id}`}>Buat Konten →</Link>}
        </div>
      </div>
    </div>
  );
}
