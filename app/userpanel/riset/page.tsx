"use client";

import Link from "next/link";
import { useState } from "react";
import { MCN_PLATFORMS, mcnPlatform, type McnPlatform, type McnTab } from "@/lib/riset-mcn";
import { RISET_ADMIN_TOOLS_VISIBLE } from "@/lib/features";
import { useResearch, type Product } from "./research-context";
import { ImportPanel } from "./import-panel";
import { useContents } from "./content-store";
import { ProductDetail } from "./product-detail";
import { commissionText, platformName, timeAgo } from "./format";
import { useFeed } from "./use-feed";

function greeting(now: Date) {
  const hour = now.getHours();
  return hour < 11 ? "Selamat pagi" : hour < 15 ? "Selamat siang" : hour < 18 ? "Selamat sore" : "Selamat malam";
}

function TopTen({ platform, tab, onDetail }: { platform: McnPlatform; tab: McnTab; onDetail: (p: Product) => void }) {
  const { categories } = mcnPlatform(platform);
  const [category, setCategory] = useState(categories[0]);
  const list = tab.key;
  // Another marketplace has its own categories.
  const shown = categories.includes(category) ? category : categories[0];
  const { rows: top, loading } = useFeed({ platform, list, category: shown, limit: 10 });

  return (
    <section className="th-card th-top">
      <header>
        <h3>{tab.icon} Top 10 {tab.label}</h3>
        <div>
          <select value={shown} onChange={(event) => setCategory(event.target.value)} aria-label={`Kategori ${tab.label}`}>
            {categories.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </div>
      </header>
      <p className="th-muted">{tab.metric}, dari peringkat di dashboard MCN.</p>
      {top.length === 0 ? (
        <p className="th-muted">{loading ? "Memuat..." : "Belum ada data."}</p>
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
  const { summary, watch, isAdmin, displayName, now, nextCampaignDays, campaigns, imports, campaignName, toggleWatch, loading } = useResearch();
  const { contents } = useContents();
  const [detail, setDetail] = useState<Product | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [platform, setPlatform] = useState<McnPlatform>("tiktok");
  const chosen = mcnPlatform(platform);
  const total = (summary?.total.tiktok ?? 0) + (summary?.total.shopee ?? 0);
  const latest = summary?.updated ?? null;
  const upcoming = campaigns.filter((campaign) => new Date(campaign.ends_on).getTime() >= now.getTime()).slice(0, 3);

  const cards = [
    {
      label: "Total produk",
      value: summary ? total : "…",
      hint: MCN_PLATFORMS.map((item) => `${summary?.total[item.key] ?? 0} ${item.label}`).join(" · "),
      href: "/userpanel/riset/produk",
    },
    ...chosen.tabs.map((tab) => ({
      label: `${tab.icon} ${tab.label}`,
      value: summary ? (summary.lists[tab.key] ?? 0) : "…",
      hint: `${tab.metric} · ${chosen.label}`,
      href: `/userpanel/riset/produk?platform=${platform}&tab=${tab.key}`,
    })),
    { label: "⭐ Tersimpan", value: watch.size, hint: "Produk di watchlist kamu", href: "/userpanel/riset/produk" },
    ...(isAdmin
      ? [{ label: "🎬 Konten", value: contents.length, hint: `${contents.filter((row) => row.status === "terjadwal").length} terjadwal · ${contents.filter((row) => row.status === "tayang").length} tayang`, href: "/userpanel/riset/jadwal" }]
      : []),
  ];

  return (
    <div className="th-dash">
      <section className="th-hero">
        <div>
          <p className="th-eyebrow">Riset Produk Picnic Club</p>
          <h1>{greeting(now)}, {displayName}!</h1>
          <p>Lihat peringkat produk TikTok Shop dan Shopee dari dashboard MCN, lengkap dengan komisinya, untuk memilih produk yang mau kamu promosikan.</p>
          <div className="th-hero-actions">
            <Link href="/userpanel/riset/produk" className="th-btn">Mulai riset</Link>
            {RISET_ADMIN_TOOLS_VISIBLE && isAdmin && (
              <button type="button" className="th-btn-o" onClick={() => setImportOpen(!importOpen)}>{importOpen ? "Tutup impor" : "Impor manual"}</button>
            )}
          </div>
        </div>
      </section>

      {isAdmin && nextCampaignDays !== null && nextCampaignDays <= 60 && (
        <Link href="/userpanel/riset/jadwal" className="th-banner">📅 Kalender Musiman H-{nextCampaignDays}: persiapkan stok dan konten sebelum kampanye berikutnya. <span>Lihat jadwal →</span></Link>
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

      {!loading && summary && total === 0 && (
        <p className="th-empty">Belum ada data. Top 10 dan statistik terisi setelah admin memasukkan data.</p>
      )}

      <div className="th-three">
        {chosen.tabs.map((tab) => <TopTen key={`${platform}-${tab.key}`} platform={platform} tab={tab} onDetail={setDetail} />)}
      </div>

      <div className="th-two">
        <section className="th-card">
          <h3>Status data</h3>
          <dl className="th-kv">
            <div><dt>Terakhir diperbarui</dt><dd>{latest ? timeAgo(latest) : "Belum ada data"}</dd></div>
            <div><dt>Sumber</dt><dd>Dashboard MCN TikTok Shop dan Shopee</dd></div>
          </dl>
          {RISET_ADMIN_TOOLS_VISIBLE && isAdmin && (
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

        {isAdmin && (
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
          <Link href="/userpanel/riset/jadwal" className="th-link">Lihat semua jadwal →</Link>
        </section>
        )}
      </div>

      {detail && <ProductDetail product={detail} saved={watch.has(detail.id)} onSave={toggleWatch} onClose={() => setDetail(null)} />}
    </div>
  );
}
