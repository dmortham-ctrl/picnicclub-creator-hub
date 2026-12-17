"use client";

import { useEffect, useMemo, useState } from "react";
import { useResearch, type Product } from "./research-context";
import { SORTS, pageWindow, sortProducts, type SortKey } from "./filters";
import { ProductCard, ProductRow } from "./product-card";
import { ProductDetail } from "./product-detail";
import { downloadCsv, productsToCsv } from "./format";
import { MCN_PLATFORMS, mcnPlatform, rankOf, type McnList, type McnPlatform } from "@/lib/riset-mcn";
import { RISET_NICHE_ENABLED } from "@/lib/features";

const PAGE_SIZE = 24;

/** The dashboards' rankings: a marketplace, one of its tabs, then one of its categories. */
export function ProductList() {
  const { products, watch, toggleWatch, isAdmin, niches, addNiche, removeNiche, loading } = useResearch();
  const [platform, setPlatform] = useState<McnPlatform>("tiktok");
  const [list, setList] = useState<McnList>("bestsellers");
  const [category, setCategory] = useState(MCN_PLATFORMS[0].categories[0]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortKey>("rank");
  const [onlyWatch, setOnlyWatch] = useState(false);
  const [view, setView] = useState<"card" | "table">("card");
  const [page, setPage] = useState(0);
  const [detail, setDetail] = useState<Product | null>(null);
  const [nicheInput, setNicheInput] = useState("");

  const { tabs, categories, commission, perSale } = mcnPlatform(platform);
  const choosePlatform = (key: McnPlatform) => {
    const next = mcnPlatform(key);
    setPlatform(next.key);
    setList(next.tabs[0].key);
    setCategory(next.categories[0]);
    setPage(0);
  };

  // The dashboard cards link here with ?platform=shopee&tab=terlaris and the like.
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search);
    const next = mcnPlatform(asked.get("platform") ?? "tiktok");
    const tab = next.tabs.find((item) => item.key === asked.get("tab")) ?? next.tabs[0];
    setPlatform(next.key);
    setList(tab.key);
    setCategory(next.categories[0]);
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const matches = products.filter((product) => {
      if (product.platform !== platform) return false;
      if (onlyWatch ? !watch.has(product.id) : rankOf(product, list, category) === undefined) return false;
      return !term || `${product.title} ${product.shop_name ?? ""}`.toLowerCase().includes(term);
    });
    if (sort !== "rank") return sortProducts(matches, sort);
    const position = (product: Product) => rankOf(product, list, category) ?? Number.MAX_SAFE_INTEGER;
    return [...matches].sort((a, b) => position(a) - position(b));
  }, [products, platform, list, category, search, onlyWatch, watch, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageRows = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);
  const reset = () => setPage(0);
  const rowProps = (product: Product) => ({ product, list, category, saved: watch.has(product.id), onSave: toggleWatch, onDetail: setDetail });

  return (
    <div className="th-list">
      <section className="th-card th-filters">
        <div className="th-seg th-platforms" role="group" aria-label="Marketplace">
          {MCN_PLATFORMS.map((item) => (
            <button key={item.key} type="button" className={platform === item.key ? "on" : ""} aria-pressed={platform === item.key} onClick={() => choosePlatform(item.key)}>
              {item.label}
            </button>
          ))}
        </div>

        <div className="th-seg" role="group" aria-label="Daftar peringkat">
          {tabs.map((tab) => (
            <button key={tab.key} type="button" className={list === tab.key ? "on" : ""} aria-pressed={list === tab.key} onClick={() => { setList(tab.key); reset(); }}>
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        <div className="th-cats" role="group" aria-label="Kategori">
          {categories.map((name) => (
            <button key={name} type="button" className={category === name ? "on" : ""} aria-pressed={category === name} onClick={() => { setCategory(name); reset(); }}>
              {name}
            </button>
          ))}
        </div>

        {RISET_NICHE_ENABLED && isAdmin && (
          <div className="th-niches" aria-label="Niche tersimpan">
            <span className="th-label">Niche saya</span>
            {niches.map((niche) => (
              <span key={niche.id} className={`th-niche${search.toLowerCase() === niche.term ? " on" : ""}`}>
                <button type="button" onClick={() => { setSearch(search.toLowerCase() === niche.term ? "" : niche.term); reset(); }}>{niche.term}</button>
                <button type="button" aria-label={`Hapus niche ${niche.term}`} onClick={() => removeNiche(niche.id)}>×</button>
              </span>
            ))}
            <form onSubmit={(event) => { event.preventDefault(); addNiche(nicheInput); setNicheInput(""); }}>
              <input value={nicheInput} onChange={(event) => setNicheInput(event.target.value)} placeholder="+ tambah niche" aria-label="Tambah niche" maxLength={60} />
            </form>
          </div>
        )}

        <div className="th-toolbar">
          <input value={search} onChange={(event) => { setSearch(event.target.value); reset(); }} placeholder="Cari judul atau toko..." aria-label="Cari produk" />
          <select value={sort} onChange={(event) => { setSort(event.target.value as SortKey); reset(); }} aria-label="Urutkan">
            {SORTS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <label className="th-check"><input type="checkbox" checked={onlyWatch} onChange={(event) => { setOnlyWatch(event.target.checked); reset(); }} /> Tersimpan ({watch.size})</label>
          <div className="th-seg th-view" role="group" aria-label="Tampilan">
            <button type="button" className={view === "card" ? "on" : ""} aria-pressed={view === "card"} onClick={() => setView("card")}>Kartu</button>
            <button type="button" className={view === "table" ? "on" : ""} aria-pressed={view === "table"} onClick={() => setView("table")}>Tabel</button>
          </div>
          {isAdmin && <button type="button" className="th-btn-o" disabled={filtered.length === 0} onClick={() => downloadCsv(`riset-${platform}-${list}-${new Date().toISOString().slice(0, 10)}.csv`, productsToCsv(filtered))} title="File CSV, bisa dibuka di Excel">Unduh Excel (CSV)</button>}
        </div>
      </section>

      <p className="th-count">{loading ? "Memuat..." : `${filtered.length} produk`}</p>
      {!loading && filtered.length === 0 && (
        <p className="th-empty">{products.some((product) => product.platform === platform && product.lists) ? "Tidak ada produk yang cocok di daftar ini." : `Belum ada data dari dashboard MCN ${mcnPlatform(platform).label}.`}</p>
      )}

      {view === "card" ? (
        <div className="th-grid">{pageRows.map((product) => <ProductCard key={product.id} {...rowProps(product)} />)}</div>
      ) : (
        pageRows.length > 0 && (
          <div className="th-tablewrap">
            <table className="th-table">
              <thead><tr><th>Produk</th><th className="n">Harga</th><th className="n">{tabs.find((tab) => tab.key === list)?.metric}</th><th className="n">{commission}</th><th className="n">{perSale}</th><th /></tr></thead>
              <tbody>{pageRows.map((product) => <ProductRow key={product.id} {...rowProps(product)} />)}</tbody>
            </table>
          </div>
        )
      )}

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

      {detail && <ProductDetail product={detail} saved={watch.has(detail.id)} onSave={toggleWatch} onClose={() => setDetail(null)} />}
    </div>
  );
}
