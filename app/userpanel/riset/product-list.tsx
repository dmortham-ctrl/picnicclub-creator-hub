"use client";

import { useEffect, useMemo, useState } from "react";
import { useResearch, type Product } from "./research-context";
import { SORTS, pageWindow, sortProducts, type SortKey } from "./filters";
import { ProductCard, ProductRow } from "./product-card";
import { ProductDetail } from "./product-detail";
import { downloadCsv, productsToCsv } from "./format";
import { MCN_PLATFORMS, MCN_SUBCATEGORIES, PRICE_RANGES, SHOPEE_CHANNELS, categoryKey, inPriceRange, listKey, mcnPlatform, rankOf, rankingFigure, type McnList, type McnPlatform, type PriceRange, type ShopeeChannel } from "@/lib/riset-mcn";
import { RISET_NICHE_ENABLED } from "@/lib/features";

const PAGE_SIZE = 24;

/** The dashboards' rankings: a marketplace, one of its tabs, then one of its categories. */
export function ProductList() {
  const { products, watch, toggleWatch, isAdmin, niches, addNiche, removeNiche, loading } = useResearch();
  const [platform, setPlatform] = useState<McnPlatform>("tiktok");
  const [list, setList] = useState<McnList>("bestsellers");
  const [category, setCategory] = useState(MCN_PLATFORMS[0].categories[0]);
  const [sub, setSub] = useState("");
  // "Platform" is Shopee's own filter; the price ranges are its dashboard's, offered for both marketplaces.
  const [channel, setChannel] = useState<ShopeeChannel>("");
  const [price, setPrice] = useState<PriceRange>("");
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
    setSub("");
    setChannel("");
    setPrice("");
    setPage(0);
  };
  const shownList = listKey(list, channel);
  const shownCategory = categoryKey(category, sub);
  // TikTok's sub-categories, offered once an import has brought their rankings.
  const subs = useMemo(
    () =>
      platform !== "tiktok"
        ? []
        : (MCN_SUBCATEGORIES[category] ?? []).filter((name) => products.some((product) => product.platform === "tiktok" && Object.values(product.lists ?? {}).some((ranking) => categoryKey(category, name) in ranking.ranks))),
    [products, platform, category],
  );
  // A platform is offered once an import has brought its ranking.
  const channels = useMemo(
    () => SHOPEE_CHANNELS.filter((item) => !item.key || products.some((product) => product.platform === "shopee" && (product.lists?.[listKey("naik", item.key)] || product.lists?.[listKey("terlaris", item.key)]))),
    [products],
  );

  // The dashboard cards link here with ?platform=shopee&tab=terlaris and the like.
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search);
    const next = mcnPlatform(asked.get("platform") ?? "tiktok");
    const tab = next.tabs.find((item) => item.key === asked.get("tab")) ?? next.tabs[0];
    setPlatform(next.key);
    setList(tab.key);
    setCategory(next.categories[0]);
  }, []);

  // A price range would leave little of the overall top 100, so it looks through every category's ranking instead.
  const pooled = price !== "" && category === categories[0] && !onlyWatch;

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const matches = products.filter((product) => {
      if (product.platform !== platform) return false;
      if (onlyWatch ? !watch.has(product.id) : pooled ? !product.lists?.[shownList] : rankOf(product, shownList, shownCategory) === undefined) return false;
      if (!inPriceRange(product.price_idr, price)) return false;
      return !term || `${product.title} ${product.shop_name ?? ""}`.toLowerCase().includes(term);
    });
    if (sort !== "rank") return sortProducts(matches, sort);
    // Ranks from different categories cannot be compared; the sales figure behind them can.
    if (pooled) return [...matches].sort((a, b) => rankingFigure(platform, b.lists?.[shownList]?.value) - rankingFigure(platform, a.lists?.[shownList]?.value));
    const position = (product: Product) => rankOf(product, shownList, shownCategory) ?? Number.MAX_SAFE_INTEGER;
    return [...matches].sort((a, b) => position(a) - position(b));
  }, [products, platform, shownList, shownCategory, price, pooled, search, onlyWatch, watch, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageRows = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);
  const reset = () => setPage(0);
  const rowProps = (product: Product) => ({ product, list: shownList, category: shownCategory, saved: watch.has(product.id), onSave: toggleWatch, onDetail: setDetail });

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

        {platform === "shopee" && channels.length > 1 && (
          <div className="th-cats" role="group" aria-label="Platform">
            <span className="th-label">Platform</span>
            {channels.map((item) => (
              <button key={item.key} type="button" className={channel === item.key ? "on" : ""} aria-pressed={channel === item.key} onClick={() => { setChannel(item.key); reset(); }}>
                {item.label}
              </button>
            ))}
          </div>
        )}

        <div className="th-cats" role="group" aria-label="Kategori">
          <span className="th-label">Kategori</span>
          {categories.map((name) => (
            <button key={name} type="button" className={category === name ? "on" : ""} aria-pressed={category === name} onClick={() => { setCategory(name); setSub(""); reset(); }}>
              {name}
            </button>
          ))}
        </div>

        {subs.length > 0 && (
          <div className="th-cats th-subcats" role="group" aria-label="Sub kategori">
            <span className="th-label">Sub kategori</span>
            {["", ...subs].map((name) => (
              <button key={name} type="button" className={sub === name ? "on" : ""} aria-pressed={sub === name} onClick={() => { setSub(name); reset(); }}>
                {name || "All"}
              </button>
            ))}
          </div>
        )}

        <div className="th-cats" role="group" aria-label="Harga">
          <span className="th-label">Harga</span>
          {PRICE_RANGES.map((item) => (
            <button key={item.key} type="button" className={price === item.key ? "on" : ""} aria-pressed={price === item.key} onClick={() => { setPrice(item.key); reset(); }}>
              {item.label}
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

      <p className="th-count">{loading ? "Memuat..." : `${filtered.length} produk${pooled ? " dari semua kategori pada rentang harga ini" : ""}`}</p>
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
