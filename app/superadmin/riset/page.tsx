"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MCN_PLATFORMS, mcnPlatform, rankOf, type McnPlatform, type McnTab } from "@/lib/riset-mcn";
import { RISET_ADMIN_TOOLS_VISIBLE } from "@/lib/features";
import { useResearch, type Product } from "./research-context";
import { ImportPanel } from "./import-panel";
import { useContents } from "./content-store";
import { ProductDetail } from "./product-detail";
import { commissionText, platformName, timeAgo } from "./format";

function greeting(now: Date) {
  const hour = now.getHours();
  return hour < 11 ? "Selamat pagi" : hour < 15 ? "Selamat siang" : hour < 18 ? "Selamat sore" : "Selamat malam";
}

function TopTen({ platform, tab, onDetail }: { platform: McnPlatform; tab: McnTab; onDetail: (p: Product) => void }) {
  const { products } = useResearch();
  const { categories } = mcnPlatform(platform);
  const [category, setCategory] = useState(categories[0]);
  const list = tab.key;
  const top = useMemo(
    () =>
      products
        .filter((product) => product.platform === platform && rankOf(product, list, category) !== undefined)
        .sort((a, b) => rankOf(a, list, category)! - rankOf(b, list, category)!)
        .slice(0, 10),
    [products, platform, list, category],
  );

  return (
    <section className="th-card th-top">
      <header>
        <h3>{tab.icon} Top 10 {tab.label}</h3>
        <div>
          <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label={`Kategori ${tab.label}`}>
            {categories.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </div>
      </header>
      <p className="th-muted">{tab.metric}, dari peringkat di dashboard MCN.</p>
      {top.length === 0 ? (
        <p className="th-muted">Belum ada data.</p>
      ) : (
        <ol>
          {top.map((product, index) => (
            <li key={product.id}>
              <button type="button" onClick={() => onDetail(product)}>
                <b className="th-rank">{index + 1}</b>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {product.image_url ? <img src={product.image_url} alt="" width={40} height={40} loading="lazy" referrerPolicy="no-referrer" /> : <span className="th-noimg-s" />}
                <span className="th-top-t"><strong>{product.title}</strong><small>{product.shop_name ?? "–"}</small></span>
                <span className="th-top-n"><strong>{product.lists?.[list]?.value ?? "–"}</strong><small>Komisi {platform === "shopee" ? "hingga " : ""}{commissionText(product)}</small></span>
              </button>
            </li>
          ))}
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
  const [platform, setPlatform] = useState<McnPlatform>("tiktok");
  const chosen = mcnPlatform(platform);
  const own = products.filter((product) => product.platform === platform);

  const latest = products.reduce<string | null>((acc, p) => (acc === null || p.last_scraped_at > acc ? p.last_scraped_at : acc), null);
  const upcoming = campaigns.filter((campaign) => new Date(campaign.ends_on).getTime() >= now.getTime()).slice(0, 3);

  const cards = [
    {
      label: "Total produk",
      value: products.length,
      hint: MCN_PLATFORMS.map((item) => `${products.filter((product) => product.platform === item.key).length} ${item.label}`).join(" · "),
      href: "/superadmin/riset/produk",
    },
    ...chosen.tabs.map((tab) => ({
      label: `${tab.icon} ${tab.label}`,
      value: own.filter((product) => product.lists?.[tab.key]).length,
      hint: `${tab.metric} · ${chosen.label}`,
      href: `/superadmin/riset/produk?platform=${platform}&tab=${tab.key}`,
    })),
    { label: "⭐ Tersimpan", value: watch.size, hint: "Produk di watchlist kamu", href: "/superadmin/riset/produk" },
    { label: "🎬 Konten", value: contents.length, hint: `${contents.filter((row) => row.status === "terjadwal").length} terjadwal · ${contents.filter((row) => row.status === "tayang").length} tayang`, href: "/superadmin/riset/jadwal" },
  ];

  return (
    <div className="th-dash">
      <section className="th-hero">
        <div>
          <p className="th-eyebrow">Riset Produk Picnic Club</p>
          <h1>{greeting(now)}, {displayName}!</h1>
          <p>Lihat peringkat produk TikTok Shop dan Shopee dari dashboard MCN, lengkap dengan komisinya, lalu bikin kontennya.</p>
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

      <div className="th-seg th-platforms" role="group" aria-label="Marketplace">
        {MCN_PLATFORMS.map((item) => (
          <button key={item.key} type="button" className={platform === item.key ? "on" : ""} aria-pressed={platform === item.key} onClick={() => setPlatform(item.key)}>
            {item.label}
          </button>
        ))}
      </div>

      <div className="th-stat-grid">
        {cards.map((card) => (
          <Link key={card.label} href={card.href} className="th-stat">
            <small>{card.label}</small>
            <strong>{card.value}</strong>
            <span>{card.hint}</span>
          </Link>
        ))}
      </div>

      {!loading && products.length === 0 && (
        <p className="th-empty">Belum ada data. Top 10 dan statistik terisi setelah admin memasukkan data.</p>
      )}

      <div className="th-three">
        {chosen.tabs.map((tab) => <TopTen key={tab.key} platform={platform} tab={tab} onDetail={setDetail} />)}
      </div>

      <div className="th-two">
        <section className="th-card">
          <h3>Status data</h3>
          <dl className="th-kv">
            <div><dt>Terakhir diperbarui</dt><dd>{latest ? timeAgo(latest) : "Belum ada data"}</dd></div>
            <div><dt>Sumber</dt><dd>Dashboard MCN TikTok Shop dan Shopee</dd></div>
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

      {detail && <ProductDetail product={detail} saved={watch.has(detail.id)} onSave={toggleWatch} onClose={() => setDetail(null)} />}
    </div>
  );
}
