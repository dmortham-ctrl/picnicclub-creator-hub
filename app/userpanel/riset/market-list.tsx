"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import { MARKET_SORTS, sortMarket, type MarketRow, type MarketSort } from "@/lib/riset-market";
import { pageWindow } from "./filters";
import { rupiah } from "./format";
import { ProductButton } from "./product-card";
import { useResearch } from "./research-context";

const PAGE_SIZE = 24;
const number = new Intl.NumberFormat("id-ID");

/** Counts per value, most frequent first. */
function tally(values: string[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

/** Products of the categories that have no ranking, ordered by how many were sold in all. */
export function MarketList({ header }: { header: ReactNode }) {
  const { version, setFlash } = useResearch();
  const [rows, setRows] = useState<MarketRow[] | null>(null);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<MarketSort>("sold");
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    const client = supabase;
    // The API hands out at most 1000 rows a request, so the list is read in slices.
    (async () => {
      const all: MarketRow[] = [];
      for (let from = 0; from < 10000; from += 1000) {
        const { data, error } = await client
          .from("research_market")
          .select("id,title,category,image_url,shop_name,price_idr,price_max_idr,sold_total,rating,commission_percent,earn_idr,rank")
          .order("category")
          .order("rank")
          .range(from, from + 999);
        if (!alive) return;
        if (error) {
          setFlash(error.message);
          break;
        }
        all.push(...((data as MarketRow[] | null) ?? []));
        if (!data || data.length < 1000) break;
      }
      setRows(all);
    })();
    return () => {
      alive = false;
    };
  }, [version, setFlash]);

  const categories = useMemo(() => tally((rows ?? []).map((row) => row.category)), [rows]);

  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    const matches = (rows ?? []).filter(
      (row) => (!category || row.category === category) && (!term || `${row.title} ${row.shop_name ?? ""}`.toLowerCase().includes(term)),
    );
    return sortMarket(matches, sort);
  }, [rows, category, search, sort]);

  const totalPages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageRows = shown.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);
  const reset = () => setPage(0);

  return (
    <>
      <section className="th-card th-filters">
        {header}
        <p className="th-muted th-kwintro">Produk dari kategori yang belum punya peringkat. Diurutkan menurut total terjual sejak produk dijual, bukan penjualan 7 hari terakhir.</p>

        <div className="th-cats" role="group" aria-label="Kategori">
          <span className="th-label">Kategori</span>
          {[["", 0] as [string, number], ...categories].map(([name, count]) => (
            <button key={name} type="button" className={category === name ? "on" : ""} aria-pressed={category === name} onClick={() => { setCategory(name); reset(); }}>
              {name || "Semua"} {name ? <small>{count}</small> : null}
            </button>
          ))}
        </div>

        <div className="th-toolbar">
          <input type="text" placeholder="Cari judul atau toko..." value={search} onChange={(event) => { setSearch(event.target.value); reset(); }} />
          <select value={sort} onChange={(event) => { setSort(event.target.value as MarketSort); reset(); }} aria-label="Urutkan">
            {MARKET_SORTS.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
          </select>
        </div>
      </section>

      <p className="th-count">{rows === null ? "Memuat..." : `${shown.length} produk`}</p>

      {rows !== null && shown.length === 0 && (
        <p className="th-empty">{rows.length ? "Tidak ada produk yang cocok." : "Belum ada data produk untuk kategori ini."}</p>
      )}

      <div className="th-grid">
        {pageRows.map((row) => (
          <article key={row.id} className="th-pcard">
            <div className="th-pimg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {row.image_url ? <img src={row.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="th-noimg">Tanpa gambar</span>}
              {category && <b className="th-badge-l">#{row.rank}</b>}
            </div>
            <div className="th-pbody">
              <h3 title={row.title}>{row.title}</h3>
              <p className="th-pcat">{[category ? null : row.category, row.shop_name].filter(Boolean).join(" · ")}</p>
              <p className="th-price">
                <strong>{rupiah(row.price_idr)}</strong>
                {row.price_max_idr ? <span> – {rupiah(row.price_max_idr)}</span> : null}
              </p>
              <dl className="th-stats">
                <div><dt>Total terjual</dt><dd>{number.format(row.sold_total)}</dd></div>
                <div><dt>Komisi affiliate</dt><dd>{row.commission_percent === null ? "–" : `${number.format(row.commission_percent)}%`}</dd></div>
                <div><dt>Komisi per penjualan</dt><dd>{rupiah(row.earn_idr)}</dd></div>
              </dl>
              <div className="th-pactions">
                <ProductButton url={`https://shop-id.tokopedia.com/pdp/${row.id}`} title={row.title} />
              </div>
            </div>
          </article>
        ))}
      </div>

      {totalPages > 1 && (
        <nav className="th-pages" aria-label="Halaman">
          <button type="button" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>‹</button>
          {pageWindow(safePage, totalPages).map((item, i) =>
            item === "gap" ? <span key={`g${i}`}>…</span> : (
              <button key={item} type="button" className={item === safePage ? "on" : ""} aria-current={item === safePage ? "page" : undefined} onClick={() => setPage(item)}>{item + 1}</button>
            ),
          )}
          <button type="button" disabled={safePage + 1 >= totalPages} onClick={() => setPage(safePage + 1)}>›</button>
        </nav>
      )}
    </>
  );
}
