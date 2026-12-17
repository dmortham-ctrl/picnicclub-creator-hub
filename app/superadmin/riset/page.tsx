"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { topCategory, type Platform } from "@/lib/research";
import { CATEGORY_TOPS } from "@/lib/categories";
import { RISET_ADMIN_TOOLS_VISIBLE } from "@/lib/features";
import { useResearch, type Product } from "./research-context";
import { ImportPanel } from "./import-panel";
import { useContents } from "./content-store";
import { ProductDetail } from "./product-detail";
import { SORTS, sortProducts, type SortKey } from "./filters";
import { countShort, leafCategory, platformName, rupiahShort, salesOf, timeAgo } from "./format";

function greeting(now: Date) {
  const hour = now.getHours();
  return hour < 11 ? "Selamat pagi" : hour < 15 ? "Selamat siang" : hour < 18 ? "Selamat sore" : "Selamat malam";
}

function TopTen({ platform, onDetail }: { platform: Platform; onDetail: (p: Product) => void }) {
  const { products } = useResearch();
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState<SortKey>("revenue");
  const own = useMemo(() => products.filter((product) => product.platform === platform), [products, platform]);
  const categories = useMemo(() => {
    const present = new Set(own.map((product) => topCategory(product.category)));
    return [...CATEGORY_TOPS.filter((name) => present.has(name)), ...[...present].filter((name) => !CATEGORY_TOPS.includes(name)).sort()];
  }, [own]);
  const top = useMemo(() => sortProducts(own.filter((product) => !category || topCategory(product.category) === category), sort).slice(0, 10), [own, category, sort]);

  return (
    <section className="th-card th-top">
      <header>
        <h3><i className={`th-dot p-${platform}`} />Top 10 {platformName(platform)}</h3>
        <div>
          <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label={`Kategori ${platformName(platform)}`}>
            <option value="">Semua kategori</option>
            {categories.map((name) => <option key={name} value={name}>{leafCategory(name)}</option>)}
          </select>
          <select value={sort} onChange={(event) => setSort(event.target.value as SortKey)} aria-label={`Urutkan ${platformName(platform)}`}>
            {SORTS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </div>
      </header>
      <p className="th-muted">Penjualan total sejak produk dijual (kecuali tertulis per bulan), dari {own.length} produk {platformName(platform)} yang sudah kita kumpulkan.</p>
      {top.length === 0 ? (
        <p className="th-muted">Belum ada produk {platformName(platform)}.</p>
      ) : (
        <ol>
          {top.map((product, index) => {
            const sales = salesOf(product);
            return (
            <li key={product.id}>
              <button type="button" onClick={() => onDetail(product)}>
                <b className="th-rank">{index + 1}</b>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {product.image_url ? <img src={product.image_url} alt="" width={40} height={40} loading="lazy" referrerPolicy="no-referrer" /> : <span className="th-noimg-s" />}
                <span className="th-top-t"><strong>{product.title}</strong><small>{leafCategory(product.category) ?? "–"}</small></span>
                <span className="th-top-n"><strong>{rupiahShort(sales.revenue)}</strong><small>{sales.sold === null ? "–" : `${sales.text.replace(/^\+/, "")} terjual${sales.monthly ? "" : " total"}`}</small></span>
              </button>
            </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export default function DashboardPage() {
  const { products, watch, displayName, now, nextCampaignDays, campaigns, imports, campaignName, toggleWatch, loading } = useResearch();
  const { contents } = useContents();
  const [detail, setDetail] = useState<Product | null>(null);
  const [importOpen, setImportOpen] = useState(false);

  const stats = useMemo(() => {
    const count = (fn: (p: Product) => boolean) => products.filter(fn).length;
    return {
      total: products.length,
      shopee: count((p) => p.platform === "shopee"),
      tiktok: count((p) => p.platform === "tiktok"),
      breakout: count((p) => p.is_breakout),
      sweet: count((p) => p.is_sweet_spot),
      sepi: count((p) => p.is_low_competition),
      risky: count((p) => p.is_risky),
    };
  }, [products]);

  const latest = products.reduce<string | null>((acc, p) => (acc === null || p.last_scraped_at > acc ? p.last_scraped_at : acc), null);
  const upcoming = campaigns.filter((campaign) => new Date(campaign.ends_on).getTime() >= now.getTime()).slice(0, 3);

  const cards = [
    { label: "Total produk", value: stats.total, hint: `${stats.shopee} Shopee · ${stats.tiktok} TikTok Shop`, href: "/superadmin/riset/produk" },
    { label: "🚀 Baru Meledak", value: stats.breakout, hint: "Skor potensi 60 ke atas", href: "/superadmin/riset/rekomendasi" },
    { label: "🎯 Siap Affiliate", value: stats.sweet, hint: "Harga, rating, dan penjualan sehat", href: "/superadmin/riset/rekomendasi" },
    { label: "💎 Pesaing Sepi", value: stats.sepi, hint: "Maksimal 3 penjual serupa", href: "/superadmin/riset/produk" },
    { label: "⭐ Tersimpan", value: watch.size, hint: "Produk di watchlist kamu", href: "/superadmin/riset/produk" },
    { label: "🎬 Konten", value: contents.length, hint: `${contents.filter((row) => row.status === "terjadwal").length} terjadwal · ${contents.filter((row) => row.status === "tayang").length} tayang`, href: "/superadmin/riset/jadwal" },
  ];

  return (
    <div className="th-dash">
      <section className="th-hero">
        <div>
          <p className="th-eyebrow">Riset Produk Picnic Club</p>
          <h1>{greeting(now)}, {displayName}!</h1>
          <p>Temukan produk Shopee dan TikTok Shop yang laris, lihat siapa pesaingnya, lalu bikin kontennya.</p>
          <div className="th-hero-actions">
            <Link href="/superadmin/riset/produk" className="th-btn">Mulai riset</Link>
            {RISET_ADMIN_TOOLS_VISIBLE && (
              <button type="button" className="th-btn-o" onClick={() => setImportOpen(!importOpen)}>{importOpen ? "Tutup impor" : "Impor manual"}</button>
            )}
          </div>
        </div>
        <aside className="th-access" aria-label="Akses">
          <p className="th-label">Akses panel</p>
          <strong>Khusus admin</strong>
          <p className="th-muted">Hanya akun admin Picnic Club yang bisa membuka panel ini. Belum ada akses untuk anggota.</p>
          <span className="th-live">● Terhubung</span>
        </aside>
      </section>

      {nextCampaignDays !== null && nextCampaignDays <= 60 && (
        <Link href="/superadmin/riset/jadwal" className="th-banner">📅 Kalender Musiman H-{nextCampaignDays}: persiapkan stok dan konten sebelum kampanye berikutnya. <span>Lihat jadwal →</span></Link>
      )}

      {importOpen && <ImportPanel onDone={() => setImportOpen(false)} />}

      <div className="th-stat-grid">
        {cards.map((card) => (
          <Link key={card.label} href={card.href} className="th-stat">
            <small>{card.label}</small>
            <strong>{card.value}</strong>
            <span>{card.hint}</span>
          </Link>
        ))}
      </div>

      {!loading && stats.total === 0 && (
        <p className="th-empty">Belum ada data. Top 10 dan statistik terisi setelah admin memasukkan data.</p>
      )}

      <div className="th-two">
        <TopTen platform="shopee" onDetail={setDetail} />
        <TopTen platform="tiktok" onDetail={setDetail} />
      </div>

      <div className="th-two">
        <section className="th-card">
          <h3>Status data</h3>
          <dl className="th-kv">
            <div><dt>Terakhir diperbarui</dt><dd>{latest ? timeAgo(latest) : "Belum ada data"}</dd></div>
            <div><dt>Produk dengan peringatan</dt><dd>{stats.risky}</dd></div>
            <div><dt>Sumber</dt><dd>Dashboard MCN TikTok Shop</dd></div>
          </dl>
          {RISET_ADMIN_TOOLS_VISIBLE && (
            <>
              <h4 className="th-h3">Riwayat pengambilan data</h4>
            {imports.length === 0 ? (
              <p className="th-muted">Belum ada riwayat.</p>
            ) : (
              <ul className="th-log">
                {imports.map((log) => (
                  <li key={log.id}>
                    <span><b>{platformName(log.platform)}</b> · {log.rows_saved} dari {log.rows_in} baris{log.note ? ` · ${log.note}` : ""}</span>
                    <small>{timeAgo(log.created_at)}</small>
                  </li>
                ))}
              </ul>
            )}
            </>
          )}
        </section>

        <section className="th-card">
          <h3>Kalender musiman</h3>
          <ul className="th-log">
            {upcoming.map((campaign) => (
              <li key={campaign.key}>
                <span><b>{campaignName[campaign.key]}</b> · {campaign.starts_on} sampai {campaign.ends_on}</span>
              </li>
            ))}
            {upcoming.length === 0 && <li><span className="th-muted">Tidak ada kampanye mendatang.</span></li>}
          </ul>
          <Link href="/superadmin/riset/jadwal" className="th-link">Lihat semua jadwal →</Link>
        </section>
      </div>

      {detail && <ProductDetail product={detail} saved={watch.has(detail.id)} campaignName={campaignName} onSave={toggleWatch} onClose={() => setDetail(null)} />}
    </div>
  );
}
