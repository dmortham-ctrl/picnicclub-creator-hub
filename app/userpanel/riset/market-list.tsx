"use client";

import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import { ALL_CATEGORIES, API_CATEGORIES, RANKED_CATEGORIES } from "@/lib/tiktok-creator-categories";
import { additions, sparkline, type SalesPoint } from "@/lib/tiktok-creator-trend";
import { countShort, rupiah, rupiahShort } from "./format";
import { ProductButton } from "./product-card";

type Item = {
  id: string;
  rank?: number;
  title: string;
  shop: string;
  image: string;
  link?: string;
  price: number | null;
  commission: number | null;
  /** TikTok's own amount for the sale price. Null when it gave none; the price is then the one before discount. */
  earning: number | null;
  total: number | null;
  /** Units added in the period; null until both ends are on record. */
  sold: number | null;
  history: SalesPoint[] | null;
  rating?: number | null;
  gmv_min?: number | null;
  gmv_max?: number | null;
  open?: boolean;
};
type Report = { until: string | null; products: Item[] };
type Slot = "7D" | "30D" | "total";

const SLOTS: { slot: Slot; label: string; days: number }[] = [
  { slot: "7D", label: "7 hari terakhir", days: 7 },
  { slot: "30D", label: "30 hari terakhir", days: 30 },
  { slot: "total", label: "Total terjual", days: 0 },
];
type Sort = "rank" | "commission" | "price";
const SORTS: { key: Sort; label: string }[] = [
  { key: "rank", label: "Peringkat" },
  { key: "commission", label: "Komisi tertinggi" },
  { key: "price", label: "Harga terendah" },
];
const date = (day: string) => new Date(`${day}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
const daysBefore = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) - days * 86_400_000).toISOString().slice(0, 10);
const productUrl = (item: Item) => item.link || `https://shop.tiktok.com/view/product/${item.id}?region=ID`;

function Trend({ item, days }: { item: Item; days: number }) {
  const values = additions(item.history);
  const line = sparkline(values, 200, 36);
  if (!line && !(days && item.sold !== null)) return null;
  return (
    <dl className="th-stats" style={{ gridTemplateColumns: "1fr" }}>
      <div>
        <dt>{days ? `Terjual ${days} hari` : "Terjual per hari"}</dt>
        {days > 0 && <dd>{item.sold === null ? "Sedang dicatat" : countShort(item.sold)}</dd>}
        {line && (
          <svg viewBox="0 0 200 36" width="100%" height="36" preserveAspectRatio="none" role="img" aria-label={`Terjual per hari: ${values.join(", ")}`}>
            <polyline points={line} fill="none" stroke="var(--th-indigo)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
      </div>
    </dl>
  );
}

function Card({ item, rank, days }: { item: Item; rank: number; days: number }) {
  const affiliate = days === 0 || item.open;
  return (
    <article className="th-pcard">
      <div className="th-pimg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {item.image ? <img src={item.image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="th-noimg">Tanpa gambar</span>}
        <b className="th-badge-l">#{rank}</b>
      </div>
      <div className="th-pbody">
        <h3 title={item.title}>{item.title}</h3>
        <p className="th-pcat">{[item.shop, item.rating ? `★ ${item.rating.toLocaleString("id-ID", { maximumFractionDigits: 1 })}` : "", item.total === null ? "" : `${countShort(item.total)} terjual`].filter(Boolean).join(" · ")}</p>
        {item.price !== null && <p className="th-price"><strong>{rupiah(item.price)}</strong>{item.earning === null && <small className="th-muted">sebelum diskon</small>}</p>}
        {days > 0 && (
          <dl className="th-stats" style={{ gridTemplateColumns: "1fr" }}>
            <div><dt>Kisaran omzet {days} hari</dt><dd>{item.gmv_min == null ? "–" : `${rupiahShort(item.gmv_min)} – ${rupiahShort(item.gmv_max ?? item.gmv_min)}`}</dd></div>
          </dl>
        )}
        {affiliate ? (
          <dl className="th-stats">
            <div><dt>Komisi</dt><dd>{item.commission === null ? "–" : `${item.commission.toLocaleString("id-ID")}%`}</dd></div>
            {item.earning !== null && <div><dt>Komisi per jual</dt><dd>{rupiah(item.earning)}</dd></div>}
          </dl>
        ) : (
          <p className="th-note" style={{ margin: 0 }}>Tidak ada di afiliasi terbuka</p>
        )}
        <Trend item={item} days={days} />
        <div className="th-pactions"><ProductButton url={productUrl(item)} title={item.title} /></div>
      </div>
    </article>
  );
}

/** All goods categories of TikTok Shop from its official API: TikTok's 7 and 30 day rankings, and total units sold. */
export function MarketList({ header }: { header?: ReactNode }) {
  const [category, setCategory] = useState(ALL_CATEGORIES.name);
  const [period, setPeriod] = useState(SLOTS[0]);
  const [openOnly, setOpenOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<Sort>("rank");
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const { slot, days } = period;

  useEffect(() => {
    if (!supabase) return;
    let current = true;
    setReport(null);
    setError("");
    supabase.rpc("research_api_report", { p_slot: slot, p_category: category }).then(({ data, error: failure }) => {
      if (!current) return;
      if (failure) {
        console.error("[riset/semua-kategori]", failure.message);
        setError(failure.code === "42501" ? "Akses Riset kamu sudah habis. Muat ulang halaman ini." : "Gagal memuat data. Coba lagi.");
      } else setReport(data as Report);
    });
    return () => {
      current = false;
    };
  }, [category, slot]);

  function choose(next: (typeof SLOTS)[number]) {
    // The running totals have no list across all categories.
    if (next.slot === "total" && category === ALL_CATEGORIES.name) setCategory(API_CATEGORIES[0].name);
    setPeriod(next);
  }

  const ranked = (report?.products ?? []).map((item, index) => ({ item, rank: item.rank ?? index + 1 }));
  const term = search.trim().toLowerCase();
  const shown = ranked
    .filter(({ item }) => (!days || !openOnly || item.open) && (!term || `${item.title} ${item.shop}`.toLowerCase().includes(term)))
    .sort((a, b) => {
      if (sort === "commission") return (b.item.commission ?? 0) - (a.item.commission ?? 0) || a.rank - b.rank;
      if (sort === "price") return (a.item.price ?? Infinity) - (b.item.price ?? Infinity) || a.rank - b.rank;
      return a.rank - b.rank;
    });

  return (
    <>
      <section className="th-card th-filters">
        {header}
        <p className="th-muted th-kwintro">
          {days
            ? "Peringkat resmi TikTok Shop Indonesia menurut omzet, diperbarui otomatis setiap hari. TikTok hanya memberi kisaran omzet."
            : "100 produk afiliasi dengan total terjual terbanyak sejak produk dijual, dicatat otomatis setiap hari."}
        </p>
        <div className="th-seg" role="group" aria-label="Periode">
          {SLOTS.map((item) => (
            <button key={item.slot} type="button" className={item === period ? "on" : ""} aria-pressed={item === period} onClick={() => choose(item)}>{item.label}</button>
          ))}
        </div>
        <div className="th-cats" role="group" aria-label="Kategori">
          <span className="th-label">Kategori</span>
          {(days ? RANKED_CATEGORIES : API_CATEGORIES).map((item) => (
            <button key={item.name} type="button" className={item.name === category ? "on" : ""} aria-pressed={item.name === category} onClick={() => setCategory(item.name)}>{item.title}</button>
          ))}
        </div>
        <div className="th-toolbar">
          <input type="text" placeholder="Cari judul atau toko..." aria-label="Cari produk" value={search} onChange={(event) => setSearch(event.target.value)} />
          <select value={sort} onChange={(event) => setSort(event.target.value as Sort)} aria-label="Urutkan">
            {SORTS.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
          </select>
          {days > 0 && <label className="th-check"><input type="checkbox" checked={openOnly} onChange={(event) => setOpenOnly(event.target.checked)} /> Hanya yang bisa diafiliasikan</label>}
        </div>
      </section>

      {error ? (
        <p className="th-note" role="alert">{error}</p>
      ) : (
        <p className="th-count" role="status">
          {!report
            ? "Memuat..."
            : !report.until
              ? "Kategori ini belum diambil. Coba lagi nanti."
              : `${shown.length} produk, ${days ? `${date(daysBefore(report.until, days - 1))} – ${date(report.until)}` : `dicatat ${date(report.until)}`}`}
        </p>
      )}
      <div className="th-grid">
        {shown.map(({ item, rank }) => <Card key={item.id} item={item} rank={rank} days={days} />)}
      </div>
    </>
  );
}
