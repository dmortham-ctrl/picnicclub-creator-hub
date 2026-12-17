"use client";

import { useMemo, useState } from "react";
import { useResearch, type Product } from "./research-context";
import { CHIPS, SORTS, matchesChip, pageWindow, sortProducts, type ChipKey, type SortKey } from "./filters";
import { ProductCard, ProductRow } from "./product-card";
import { ProductDetail } from "./product-detail";
import { downloadCsv, leafCategory, productsToCsv } from "./format";
import { topCategory, type Platform } from "@/lib/research";
import { CATEGORY_TOPS, subCategory, subsOf } from "@/lib/categories";
import { RISET_NICHE_ENABLED } from "@/lib/features";

const PAGE_SIZE = 24;

type Props = {
  /** Pre-filters applied before the user's own filters (e.g. Rekomendasi tabs). */
  base?: (product: Product) => boolean;
  initialChips?: ChipKey[];
  initialSort?: SortKey;
  emptyHint?: string;
  csvName?: string;
};

export function ProductList({ base, initialChips = [], initialSort = "revenue", emptyHint, csvName = "riset-produk" }: Props) {
  const { products, nearKeys, campaignName, watch, toggleWatch, niches, addNiche, removeNiche, loading } = useResearch();
  const [platform, setPlatform] = useState<"all" | Platform>("all");
  const [chips, setChips] = useState<Set<ChipKey>>(new Set(initialChips));
  const [category, setCategory] = useState("");
  const [sub, setSub] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortKey>(initialSort);
  const [onlyWatch, setOnlyWatch] = useState(false);
  const [view, setView] = useState<"card" | "table">("card");
  const [page, setPage] = useState(0);
  const [detail, setDetail] = useState<Product | null>(null);
  const [nicheInput, setNicheInput] = useState("");

  const scoped = useMemo(() => (base ? products.filter(base) : products), [products, base]);
  const inPlatform = useMemo(() => scoped.filter((product) => platform === "all" || product.platform === platform), [scoped, platform]);

  const platformCounts = useMemo(
    () => ({ all: scoped.length, shopee: scoped.filter((p) => p.platform === "shopee").length, tiktok: scoped.filter((p) => p.platform === "tiktok").length }),
    [scoped],
  );
  const chipCounts = useMemo(() => {
    const result = {} as Record<ChipKey, number>;
    for (const chip of CHIPS) result[chip.key] = inPlatform.filter((product) => matchesChip(product, chip.key, nearKeys)).length;
    return result;
  }, [inPlatform, nearKeys]);
  // All TikTok Shop top categories in the sitemap's order (empty ones dimmed); anything outside them (should not happen) goes last.
  const categories = useMemo(() => {
    const tally = new Map<string, number>();
    for (const product of inPlatform) tally.set(topCategory(product.category), (tally.get(topCategory(product.category)) ?? 0) + 1);
    const known = CATEGORY_TOPS.map((name): [string, number] => [name, tally.get(name) ?? 0]);
    const extra = [...tally.entries()].filter(([name]) => !CATEGORY_TOPS.includes(name) && name !== "Lainnya").sort((a, b) => b[1] - a[1]);
    return [...known, ...extra];
  }, [inPlatform]);

  // Every sub-category of the chosen top (empty ones dimmed), plus "Lainnya" for products only matched at the top level.
  const subs = useMemo(() => {
    if (!category) return [];
    const tally = new Map<string, number>();
    for (const product of inPlatform) {
      if (topCategory(product.category) !== category) continue;
      const name = subCategory(product.category) ?? "Lainnya";
      tally.set(name, (tally.get(name) ?? 0) + 1);
    }
    const names = [...subsOf(category), ...[...tally.keys()].filter((name) => !subsOf(category).includes(name))];
    return names.map((name): [string, number] => [name, tally.get(name) ?? 0]).filter(([name, count]) => count > 0 || name !== "Lainnya");
  }, [inPlatform, category]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = inPlatform.filter((product) => {
      if (category && topCategory(product.category) !== category) return false;
      if (category && sub && (subCategory(product.category) ?? "Lainnya") !== sub) return false;
      if (term && !`${product.title} ${product.category ?? ""} ${product.shop_name ?? ""}`.toLowerCase().includes(term)) return false;
      if (onlyWatch && !watch.has(product.id)) return false;
      for (const key of chips) if (!matchesChip(product, key, nearKeys)) return false;
      return true;
    });
    return sortProducts(list, sort);
  }, [inPlatform, category, sub, search, onlyWatch, watch, chips, nearKeys, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageRows = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  const reset = () => setPage(0);
  function toggleChip(key: ChipKey) {
    const next = new Set(chips);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setChips(next);
    reset();
  }

  const cardProps = (product: Product) => ({ product, saved: watch.has(product.id), campaignName, onSave: toggleWatch, onDetail: setDetail });

  return (
    <div className="th-list">
      <section className="th-card th-filters">
        <div className="th-seg" role="group" aria-label="Platform">
          {([["all", "Semua"], ["shopee", "Shopee"], ["tiktok", "TikTok Shop"]] as const).map(([key, label]) => (
            <button key={key} type="button" className={platform === key ? "on" : ""} aria-pressed={platform === key} onClick={() => { setPlatform(key); reset(); }}>
              {label} <span>{platformCounts[key]}</span>
            </button>
          ))}
        </div>

        <div className="th-chips" role="group" aria-label="Filter pintar">
          {CHIPS.map((chip) => (
            <button key={chip.key} type="button" title={chip.hint} className={chips.has(chip.key) ? "on" : ""} aria-pressed={chips.has(chip.key)} onClick={() => toggleChip(chip.key)}>
              {chip.label} <span>{chipCounts[chip.key]}</span>
            </button>
          ))}
        </div>

        {RISET_NICHE_ENABLED && (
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
            <small className="th-muted">Niche ikut mendapat giliran pengambilan data otomatis, sekitar seminggu sekali.</small>
          </div>
        )}

        {categories.length > 0 && (
          <div className="th-cats" role="group" aria-label="Kategori">
            <button type="button" className={category === "" ? "on" : ""} aria-pressed={category === ""} onClick={() => { setCategory(""); setSub(""); reset(); }}>Semua kategori</button>
            {categories.map(([name, count]) => (
              <button key={name} type="button" className={`${category === name ? "on" : ""}${count === 0 ? " empty" : ""}`} aria-pressed={category === name} onClick={() => { setCategory(category === name ? "" : name); setSub(""); reset(); }}>
                {leafCategory(name)} <span>{count}</span>
              </button>
            ))}
          </div>
        )}

        {subs.length > 0 && (
          <div className="th-cats th-subcats" role="group" aria-label={`Sub-kategori ${leafCategory(category)}`}>
            <button type="button" className={sub === "" ? "on" : ""} aria-pressed={sub === ""} onClick={() => { setSub(""); reset(); }}>Semua {leafCategory(category)}</button>
            {subs.map(([name, count]) => (
              <button key={name} type="button" className={`${sub === name ? "on" : ""}${count === 0 ? " empty" : ""}`} aria-pressed={sub === name} onClick={() => { setSub(sub === name ? "" : name); reset(); }}>
                {name} <span>{count}</span>
              </button>
            ))}
          </div>
        )}

        <div className="th-toolbar">
          <input value={search} onChange={(event) => { setSearch(event.target.value); reset(); }} placeholder="Cari judul, kategori, atau toko..." aria-label="Cari produk" />
          <select value={sort} onChange={(event) => { setSort(event.target.value as SortKey); reset(); }} aria-label="Urutkan">
            {SORTS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <label className="th-check"><input type="checkbox" checked={onlyWatch} onChange={(event) => { setOnlyWatch(event.target.checked); reset(); }} /> Tersimpan ({watch.size})</label>
          <div className="th-seg th-view" role="group" aria-label="Tampilan">
            <button type="button" className={view === "card" ? "on" : ""} aria-pressed={view === "card"} onClick={() => setView("card")}>Kartu</button>
            <button type="button" className={view === "table" ? "on" : ""} aria-pressed={view === "table"} onClick={() => setView("table")}>Tabel</button>
          </div>
          <button type="button" className="th-btn-o" disabled={filtered.length === 0} onClick={() => downloadCsv(`${csvName}-${new Date().toISOString().slice(0, 10)}.csv`, productsToCsv(filtered))} title="File CSV, bisa dibuka di Excel">Unduh Excel (CSV)</button>
        </div>
      </section>

      <p className="th-count">{loading ? "Memuat..." : `${filtered.length} produk`}</p>
      {!loading && products.length === 0 && <p className="th-empty">Belum ada produk.</p>}
      {!loading && products.length > 0 && filtered.length === 0 && <p className="th-empty">{emptyHint ?? "Tidak ada produk yang cocok dengan filter ini."}</p>}

      {view === "card" ? (
        <div className="th-grid">{pageRows.map((product) => <ProductCard key={product.id} {...cardProps(product)} />)}</div>
      ) : (
        pageRows.length > 0 && (
          <div className="th-tablewrap">
            <table className="th-table">
              <thead><tr><th>Produk</th><th className="n">Harga</th><th className="n">Terjual</th><th className="n">Omzet (est)</th><th className="n">Tumbuh</th><th className="n">Rating</th><th className="n">Skor</th><th /></tr></thead>
              <tbody>{pageRows.map((product) => <ProductRow key={product.id} {...cardProps(product)} />)}</tbody>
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

      {detail && <ProductDetail product={detail} saved={watch.has(detail.id)} campaignName={campaignName} onSave={toggleWatch} onClose={() => setDetail(null)} />}
    </div>
  );
}
