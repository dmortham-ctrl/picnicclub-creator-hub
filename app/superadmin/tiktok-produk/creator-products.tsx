"use client";

import { useEffect, useState } from "react";
import { countShort, rupiah } from "@/app/userpanel/riset/format";
import { ProductButton } from "@/app/userpanel/riset/product-card";
import { API_CATEGORIES } from "@/lib/tiktok-creator-categories";
import { additions, sparkline, type SalesPoint } from "@/lib/tiktok-creator-trend";

type Item = {
  id: string;
  title: string;
  shop: string;
  price: number | null;
  commission: number | null;
  earning: number | null;
  link: string;
  image: string;
  total: number;
  sold: number;
  history: SalesPoint[] | null;
};
type Report = { day: string | null; availableFrom: string | null; products: Item[]; doneToday: number };

const PERIODS = [
  { days: 0, label: "Total" },
  { days: 7, label: "7 hari terakhir" },
  { days: 30, label: "30 hari terakhir" },
];
const date = (day: string) => new Date(`${day}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
const daysBefore = (day: string, days: number) => {
  const at = new Date(`${day}T00:00:00Z`);
  at.setUTCDate(at.getUTCDate() - days);
  return at.toISOString().slice(0, 10);
};

function Trend({ item, days }: { item: Item; days: number }) {
  const values = additions(item.history);
  const line = sparkline(values, 200, 36);
  return (
    <dl className="th-stats" style={{ gridTemplateColumns: "1fr" }}>
      <div>
        <dt>{days ? `Terjual ${days} hari terakhir` : "Tren terjual per hari"}</dt>
        {days > 0 && <dd>{countShort(item.sold)}</dd>}
        {line ? (
          <svg viewBox="0 0 200 36" width="100%" height="36" preserveAspectRatio="none" role="img" aria-label={`Terjual per hari: ${values.join(", ")}`}>
            <polyline points={line} fill="none" stroke="var(--th-indigo)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
        ) : (
          !days && <dd style={{ fontSize: 12, fontWeight: 500 }}>Muncul setelah 3 hari tercatat</dd>
        )}
      </div>
    </dl>
  );
}

export function CreatorProducts() {
  const [category, setCategory] = useState(API_CATEGORIES[0]);
  const [days, setDays] = useState(0);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true;
    setReport(null);
    setError("");
    fetch(`/api/superadmin/tiktok-creator/report?${new URLSearchParams({ category: category.name, days: String(days) })}`)
      .then(async (response) => {
        const body = await response.json().catch(() => null);
        if (!response.ok || !body) throw new Error(body?.error ?? `HTTP ${response.status}`);
        if (current) setReport(body as Report);
      })
      .catch((reason: Error) => current && setError(reason.message));
    return () => {
      current = false;
    };
  }, [category, days]);

  const waiting = report && days > 0 && (!report.day || !report.availableFrom || report.day < report.availableFrom);

  return (
    <div className="th" style={{ minHeight: 0, background: "transparent" }}>
      <div className="th-list">
        <p className="th-muted" style={{ marginTop: 24 }}>Angka terjual dicatat otomatis dari API TikTok setiap hari. Angka 7 dan 30 hari adalah selisih dari catatan itu, bukan perkiraan, dan hanya untuk produk yang masuk 100 teratas menurut total terjual.</p>
        <div className="th-seg" role="group" aria-label="Periode">
          {PERIODS.map((period) => (
            <button key={period.days} type="button" className={period.days === days ? "on" : ""} aria-pressed={period.days === days} onClick={() => setDays(period.days)}>{period.label}</button>
          ))}
        </div>
        <div className="th-cats" role="group" aria-label="Kategori">
          {API_CATEGORIES.map((item) => (
            <button key={item.name} type="button" className={item === category ? "on" : ""} aria-pressed={item === category} onClick={() => setCategory(item)}>{item.title}</button>
          ))}
        </div>
        {error && <p className="th-note" role="alert">{error}</p>}
        {!report && !error && <p className="th-count" role="status">Memuat...</p>}
        {report && (
          <p className="th-count" role="status">
            {!report.day
              ? "Kategori ini belum tercatat."
              : waiting
                ? `Belum tersedia. Data ${days} hari mulai ada ${date(report.availableFrom!)}.`
                : `${report.products.length} produk, ${days ? `${date(daysBefore(report.day, days))} – ${date(report.day)}` : `dicatat ${date(report.day)}`}`}
            {` · Pencatatan hari ini: ${report.doneToday} dari ${API_CATEGORIES.length} kategori`}
          </p>
        )}
        {!waiting && (
          <div className="th-grid">
            {report?.products.map((item, index) => (
              <article key={item.id} className="th-pcard">
                <div className="th-pimg">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {item.image ? <img src={item.image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="th-noimg">Tanpa gambar</span>}
                  <b className="th-badge-l">#{index + 1}</b>
                </div>
                <div className="th-pbody">
                  <h3 title={item.title}>{item.title}</h3>
                  <p className="th-pcat">{[item.shop, `${countShort(item.total)} terjual`].filter(Boolean).join(" · ")}</p>
                  <p className="th-price"><strong>{rupiah(item.price)}</strong></p>
                  <dl className="th-stats">
                    <div><dt>Komisi</dt><dd>{item.commission === null ? "–" : `${item.commission.toLocaleString("id-ID")}%`}</dd></div>
                    <div><dt>Komisi per jual</dt><dd>{rupiah(item.earning)}</dd></div>
                  </dl>
                  <Trend item={item} days={days} />
                  <div className="th-pactions">
                    {item.link ? <ProductButton url={item.link} title={item.title} /> : <span className="th-btn is-off">Lihat produk</span>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
