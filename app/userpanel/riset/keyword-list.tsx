"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import { KEYWORD_SORTS, demandPerProduct, sortKeywords, type Keyword, type KeywordSort } from "@/lib/riset-trending";
import { pageWindow } from "./filters";
import { useResearch } from "./research-context";
import { TikTokSearchLink } from "./tiktok-search-link";

const PAGE_SIZE = 30;
const number = new Intl.NumberFormat("id-ID");

/** Counts per value, most frequent first. */
function tally(values: (string | null)[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const value of values) if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

/** What shoppers are searching for, with how many products already answer it. */
export function KeywordList({ header }: { header: ReactNode }) {
  const { version, setFlash } = useResearch();
  const [rows, setRows] = useState<Keyword[] | null>(null);
  const [category, setCategory] = useState("");
  const [source, setSource] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<KeywordSort>("search");
  const [page, setPage] = useState(0);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    supabase
      .from("research_keywords")
      .select("id,keyword,category,subcategory,leaf,source,tags,search_volume,active_products,rank,images")
      .order("rank")
      .limit(1000)
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) setFlash(error.message);
        setRows((data as Keyword[] | null) ?? []);
      });
    return () => {
      alive = false;
    };
  }, [version, setFlash]);

  const categories = useMemo(() => tally((rows ?? []).map((row) => row.category)), [rows]);
  const sources = useMemo(() => tally((rows ?? []).map((row) => row.source)), [rows]);

  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    const matches = (rows ?? []).filter(
      (row) =>
        (!category || row.category === category) &&
        (!source || row.source === source) &&
        (!term || `${row.keyword} ${row.leaf ?? ""} ${row.subcategory ?? ""}`.toLowerCase().includes(term)),
    );
    return sortKeywords(matches, sort);
  }, [rows, category, source, search, sort]);

  const totalPages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageRows = shown.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);
  const reset = () => setPage(0);

  async function copy(row: Keyword) {
    try {
      await navigator.clipboard.writeText(row.keyword);
      setCopied(row.id);
      setTimeout(() => setCopied((current) => (current === row.id ? "" : current)), 1500);
    } catch {
      setFlash("Tidak bisa menyalin. Salin kata kuncinya secara manual.");
    }
  }

  return (
    <>
      <section className="th-card th-filters">
        {header}
        <p className="th-muted th-kwintro">Kata kunci yang sedang banyak dicari pembeli. Makin sedikit produk aktif, makin kecil persaingannya.</p>

        {sources.length > 1 && (
          <div className="th-cats" role="group" aria-label="Sumber">
            <span className="th-label">Sumber</span>
            {[["", rows?.length ?? 0] as [string, number], ...sources].map(([name, count]) => (
              <button key={name} type="button" className={source === name ? "on" : ""} aria-pressed={source === name} onClick={() => { setSource(name); reset(); }}>
                {name || "Semua"} {name ? <small>{count}</small> : null}
              </button>
            ))}
          </div>
        )}

        <div className="th-cats" role="group" aria-label="Kategori">
          <span className="th-label">Kategori</span>
          {[["", 0] as [string, number], ...categories].map(([name, count]) => (
            <button key={name} type="button" className={category === name ? "on" : ""} aria-pressed={category === name} onClick={() => { setCategory(name); reset(); }}>
              {name || "Semua"} {name ? <small>{count}</small> : null}
            </button>
          ))}
        </div>

        <div className="th-toolbar">
          <input type="text" placeholder="Cari kata kunci atau kategori..." value={search} onChange={(event) => { setSearch(event.target.value); reset(); }} />
          <select value={sort} onChange={(event) => { setSort(event.target.value as KeywordSort); reset(); }} aria-label="Urutkan">
            {KEYWORD_SORTS.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
          </select>
        </div>
      </section>

      <p className="th-count">{rows === null ? "Memuat..." : `${shown.length} kata kunci`}</p>

      {rows !== null && shown.length === 0 && (
        <p className="th-empty">{rows.length ? "Tidak ada kata kunci yang cocok." : "Belum ada data kata kunci trending."}</p>
      )}

      <div className="th-kwlist">
        {pageRows.map((row) => (
          <article key={row.id} className="th-kwrow">
            <b className="th-kwrank">#{row.rank}</b>
            <div className="th-kwimgs">
              {row.images.map((url) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={url} src={url} alt="" loading="lazy" referrerPolicy="no-referrer" />
              ))}
            </div>
            <div className="th-kwbody">
              <h3>{row.keyword}</h3>
              <p className="th-kwpath">{[row.category, row.subcategory, row.leaf].filter(Boolean).join(" › ")}</p>
              {(row.source || row.tags.length > 0) && (
                <div className="th-kwtags">
                  {row.source && <span className="th-tag">{row.source}</span>}
                  {row.tags.map((tag) => <span key={tag} className="th-tag t-sweet">{tag}</span>)}
                </div>
              )}
            </div>
            <dl className="th-kwmetrics">
              <div><dt>Pencarian</dt><dd>{number.format(row.search_volume)}</dd></div>
              <div><dt>Produk aktif</dt><dd>{number.format(row.active_products)}</dd></div>
              <div><dt>Pencarian per produk</dt><dd>{number.format(Math.round(demandPerProduct(row) * 10) / 10)}</dd></div>
            </dl>
            <div className="th-kwactions">
              <TikTokSearchLink className="th-btn" term={row.keyword}>Cari produk</TikTokSearchLink>
              <button type="button" className="th-btn-o" onClick={() => copy(row)}>{copied === row.id ? "Tersalin" : "Salin"}</button>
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
