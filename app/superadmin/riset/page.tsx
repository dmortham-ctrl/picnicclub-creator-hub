"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { BrandLogo } from "@/app/components/brand-logo";
import { CmsSidebar } from "../sidebar";
import { campaignIsNear, daysUntil, parseImport, type Campaign, type Platform } from "@/lib/research";

type Product = {
  id: string;
  platform: Platform;
  title: string;
  category: string | null;
  image_url: string | null;
  product_url: string | null;
  shop_name: string | null;
  location: string | null;
  price_idr: number | null;
  rating: number | null;
  sold_month_est: number | null;
  revenue_month_est_idr: number | null;
  growth_percent: number | null;
  commission_percent: number | null;
  breakout_score: number;
  is_breakout: boolean;
  is_sweet_spot: boolean;
  competitor_shops: number | null;
  is_low_competition: boolean;
  seasonal_tag: string | null;
  is_risky: boolean;
  risk_reason: string | null;
  last_scraped_at: string;
};

const COLUMNS =
  "id,platform,title,category,image_url,product_url,shop_name,location,price_idr,rating,sold_month_est,revenue_month_est_idr,growth_percent,commission_percent,breakout_score,is_breakout,is_sweet_spot,competitor_shops,is_low_competition,seasonal_tag,is_risky,risk_reason,last_scraped_at";
const PAGE_SIZE = 25;

type ChipKey = "breakout" | "sweet" | "sepi" | "musim" | "waspada";
const CHIPS: { key: ChipKey; label: string; hint: string }[] = [
  { key: "breakout", label: "Baru Meledak", hint: "Skor meledak 60 ke atas: pertumbuhan cepat, produk baru, volume nyata" },
  { key: "sweet", label: "Siap Affiliate", hint: "Harga Rp30–150 rb, rating 4,7 ke atas, terjual minimal 10 per bulan" },
  { key: "sepi", label: "Pesaing Sepi", hint: "Maksimal 3 penjual dengan produk serupa di katalog kita (estimasi kasar)" },
  { key: "musim", label: "Musim Berikutnya", hint: "Cocok dengan kampanye yang sedang berjalan atau mulai dalam 60 hari" },
  { key: "waspada", label: "Sembunyikan Waspada", hint: "Sembunyikan produk yang angkanya tidak masuk akal" },
];

const SORTS = [
  ["revenue", "Omzet terbesar"],
  ["sold", "Terjual terbanyak"],
  ["score", "Skor meledak"],
  ["growth", "Pertumbuhan"],
  ["price", "Harga termurah"],
  ["recent", "Terbaru diambil"],
] as const;
type SortKey = (typeof SORTS)[number][0];

const idr = new Intl.NumberFormat("id-ID");
const rupiah = (n: number | null) => (n === null ? "–" : `Rp${idr.format(Math.round(n))}`);
function rupiahShort(n: number | null) {
  if (n === null) return "–";
  if (n >= 1e9) return `Rp${(n / 1e9).toFixed(1).replace(".", ",")} M`;
  if (n >= 1e6) return `Rp${(n / 1e6).toFixed(1).replace(".", ",")} jt`;
  if (n >= 1e3) return `Rp${Math.round(n / 1e3)} rb`;
  return `Rp${Math.round(n)}`;
}
const platformName = (p: Platform) => (p === "shopee" ? "Shopee" : "TikTok Shop");
const leaf = (category: string | null) => (category ? category.split("›").pop()?.trim() ?? category : null);

export default function ResearchPage() {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [watch, setWatch] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const [platform, setPlatform] = useState<"all" | Platform>("all");
  const [chips, setChips] = useState<Set<ChipKey>>(new Set());
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortKey>("revenue");
  const [onlyWatch, setOnlyWatch] = useState(false);
  const [page, setPage] = useState(0);

  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [rate, setRate] = useState("16500");
  const [importing, setImporting] = useState(false);

  const now = useMemo(() => new Date(), []);

  const load = useCallback(async () => {
    if (!supabase) return;
    const client = supabase;
    setLoading(true);
    const all: Product[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await client.from("research_products").select(COLUMNS).order("id").range(from, from + 999);
      if (error) {
        setMessage(error.message);
        break;
      }
      all.push(...((data as Product[]) ?? []));
      if (!data || data.length < 1000) break;
    }
    setProducts(all);
    const [{ data: campaignRows }, { data: watchRows }] = await Promise.all([
      client.from("research_campaigns").select("key,name,starts_on,peak_on,ends_on,keywords").order("sort_order"),
      client.from("research_watchlist").select("product_id"),
    ]);
    setCampaigns((campaignRows as Campaign[]) ?? []);
    setWatch(new Set((watchRows ?? []).map((row) => row.product_id as string)));
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    client.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        setAuthorized(false);
        return setMessage("Silakan login sebagai admin terlebih dahulu.");
      }
      const { data: isAdmin } = await client.rpc("is_admin");
      if (isAdmin !== true) {
        setAuthorized(false);
        return setMessage("Riset Produk hanya tersedia untuk admin.");
      }
      setUserId(data.user.id);
      setAuthorized(true);
      load();
    });
  }, [load]);

  const nearKeys = useMemo(() => new Set(campaigns.filter((campaign) => campaignIsNear(campaign, now)).map((campaign) => campaign.key)), [campaigns, now]);
  const campaignName = useMemo(() => Object.fromEntries(campaigns.map((campaign) => [campaign.key, campaign.name])), [campaigns]);

  const matchesChip = useCallback(
    (product: Product, key: ChipKey) => {
      if (key === "breakout") return product.is_breakout;
      if (key === "sweet") return product.is_sweet_spot;
      if (key === "sepi") return product.is_low_competition;
      if (key === "musim") return product.seasonal_tag !== null && nearKeys.has(product.seasonal_tag);
      return !product.is_risky;
    },
    [nearKeys],
  );

  const inPlatform = useMemo(() => products.filter((product) => platform === "all" || product.platform === platform), [products, platform]);

  const counts = useMemo(() => {
    const result = {} as Record<ChipKey, number>;
    for (const chip of CHIPS) result[chip.key] = inPlatform.filter((product) => matchesChip(product, chip.key)).length;
    return result;
  }, [inPlatform, matchesChip]);

  const platformCounts = useMemo(() => ({ all: products.length, shopee: products.filter((p) => p.platform === "shopee").length, tiktok: products.filter((p) => p.platform === "tiktok").length }), [products]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = inPlatform.filter((product) => {
      if (term && !`${product.title} ${product.category ?? ""} ${product.shop_name ?? ""}`.toLowerCase().includes(term)) return false;
      if (onlyWatch && !watch.has(product.id)) return false;
      for (const key of chips) if (!matchesChip(product, key)) return false;
      return true;
    });
    const value = (p: Product): number => {
      if (sort === "revenue") return p.revenue_month_est_idr ?? -1;
      if (sort === "sold") return p.sold_month_est ?? -1;
      if (sort === "score") return p.breakout_score;
      if (sort === "growth") return p.growth_percent ?? -1e9;
      if (sort === "price") return p.price_idr === null ? -Infinity : -p.price_idr;
      return new Date(p.last_scraped_at).getTime();
    };
    return list.sort((a, b) => value(b) - value(a));
  }, [inPlatform, search, onlyWatch, watch, chips, matchesChip, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  function toggleChip(key: ChipKey) {
    const next = new Set(chips);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setChips(next);
    setPage(0);
  }

  async function toggleWatch(product: Product) {
    if (!supabase || !userId) return;
    const saved = watch.has(product.id);
    const { error } = saved
      ? await supabase.from("research_watchlist").delete().eq("product_id", product.id).eq("owner_id", userId)
      : await supabase.from("research_watchlist").insert({ owner_id: userId, product_id: product.id });
    if (error) return setMessage(error.message);
    const next = new Set(watch);
    if (saved) next.delete(product.id);
    else next.add(product.id);
    setWatch(next);
  }

  async function readFile(file: File | undefined) {
    if (file) setImportText(await file.text());
  }

  async function runImport() {
    if (!supabase || !userId) return;
    const usdToIdr = Number(rate.replace(/[^\d.]/g, ""));
    if (!usdToIdr || usdToIdr < 1000) return setMessage("Isi kurs USD ke Rupiah dengan angka yang masuk akal, misalnya 16500.");
    const parsed = parseImport(importText, { usdToIdr, campaigns });
    if (parsed.error) return setMessage(parsed.error);
    setImporting(true);
    setMessage(`Menyimpan ${parsed.rows.length} produk...`);
    let saved = 0;
    for (let i = 0; i < parsed.rows.length; i += 200) {
      const chunk = parsed.rows.slice(i, i + 200);
      const { error } = await supabase.from("research_products").upsert(chunk, { onConflict: "platform,external_id" });
      if (error) {
        setImporting(false);
        return setMessage(`Gagal menyimpan: ${error.message}`);
      }
      saved += chunk.length;
    }
    await supabase.rpc("research_refresh_competition");
    await supabase.from("research_imports").insert({
      created_by: userId,
      source: parsed.rows[0]?.source ?? "manual",
      platform: parsed.platform ?? "unknown",
      period: parsed.rows[0]?.period ?? null,
      rows_in: parsed.total,
      rows_saved: saved,
      note: parsed.skipped ? `${parsed.skipped} baris dilewati` : null,
    });
    setImporting(false);
    setImportText("");
    setImportOpen(false);
    setMessage(`${saved} produk tersimpan${parsed.skipped ? `, ${parsed.skipped} baris dilewati` : ""}.`);
    await load();
  }

  const header = (
    <div className="cms-header admin-topbar">
      <BrandLogo href="/superadmin" />
      <Link href="/" className="button-outline">View website ↗</Link>
    </div>
  );

  if (authorized !== true) {
    return (
      <main className="admin-wrap cms-shell">
        <CmsSidebar />
        <div className="cms-main">
          {header}
          <p className="cms-message">{authorized === null ? "Memeriksa akses..." : message}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-wrap cms-shell">
      <CmsSidebar />
      <div className="cms-main rs">
        {header}
        <section className="admin-card rs-intro">
          <div>
            <h2>Riset Produk</h2>
            <p>Produk Shopee dan TikTok Shop yang sedang naik. Terjual per bulan dan omzet adalah <strong>estimasi</strong>. Panel ini hanya terlihat oleh admin.</p>
          </div>
          <button className="button-outline" type="button" onClick={() => setImportOpen(!importOpen)}>{importOpen ? "Tutup impor" : "Impor data Apify"}</button>
        </section>

        {message && <p className="cms-message">{message}</p>}

        {importOpen && (
          <section className="admin-card rs-import">
            <h3>Impor hasil scraper</h3>
            <p>Di Apify, buka hasil run (Output), unduh dataset sebagai <strong>JSON</strong>, lalu pilih file-nya di sini atau tempel isinya. Cocok untuk scraper TikTok Shop Top Products dan Shopee Scraper.</p>
            <div className="rs-import-row">
              <label>Kurs USD ke Rupiah<input value={rate} onChange={(event) => setRate(event.target.value)} inputMode="numeric" /></label>
              <label>File JSON<input type="file" accept=".json,application/json" onChange={(event) => readFile(event.target.files?.[0])} /></label>
            </div>
            <textarea value={importText} onChange={(event) => setImportText(event.target.value)} placeholder="Atau tempel isi JSON di sini" rows={5} aria-label="Isi JSON dataset" />
            <div className="rs-import-actions">
              <small>Omzet TikTok Shop dari Apify dalam dolar, jadi dikonversi dengan kurs di atas. Produk yang sama diperbarui, bukan digandakan.</small>
              <button className="button-lime" type="button" disabled={importing || !importText.trim()} onClick={runImport}>{importing ? "Menyimpan..." : "Impor"}</button>
            </div>
          </section>
        )}

        <section className="admin-card rs-filters">
          <div className="rs-seg" role="group" aria-label="Platform">
            {([["all", "Semua"], ["shopee", "Shopee"], ["tiktok", "TikTok Shop"]] as const).map(([key, label]) => (
              <button key={key} type="button" className={platform === key ? "on" : ""} aria-pressed={platform === key} onClick={() => { setPlatform(key); setPage(0); }}>
                {label} <span>{platformCounts[key]}</span>
              </button>
            ))}
          </div>
          <div className="rs-chips" role="group" aria-label="Filter pintar">
            {CHIPS.map((chip) => (
              <button key={chip.key} type="button" title={chip.hint} className={chips.has(chip.key) ? "on" : ""} aria-pressed={chips.has(chip.key)} onClick={() => toggleChip(chip.key)}>
                {chip.label} <span>{counts[chip.key]}</span>
              </button>
            ))}
          </div>
          <div className="rs-toolbar">
            <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }} placeholder="Cari judul, kategori, atau toko..." aria-label="Cari produk" />
            <select value={sort} onChange={(event) => { setSort(event.target.value as SortKey); setPage(0); }} aria-label="Urutkan">
              {SORTS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
            <label className="rs-check"><input type="checkbox" checked={onlyWatch} onChange={(event) => { setOnlyWatch(event.target.checked); setPage(0); }} /> Watchlist ({watch.size})</label>
          </div>
        </section>

        <section className="admin-card rs-list">
          <div className="rs-count">{loading ? "Memuat..." : `${filtered.length} produk`}</div>
          {!loading && products.length === 0 && <p className="rs-empty">Belum ada produk. Klik <strong>Impor data Apify</strong> untuk memasukkan hasil scraper pertama.</p>}
          {!loading && products.length > 0 && filtered.length === 0 && <p className="rs-empty">Tidak ada produk yang cocok dengan filter ini.</p>}
          {pageRows.map((product) => (
            <article className="rs-row" key={product.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {product.image_url ? <img className="rs-img" src={product.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" width={56} height={56} /> : <span className="rs-img rs-img-empty" />}
              <div className="rs-info">
                <h4>{product.product_url ? <a href={product.product_url} target="_blank" rel="noopener noreferrer">{product.title}</a> : product.title}</h4>
                <p className="rs-meta">
                  <b className={`rs-plat rs-${product.platform}`}>{platformName(product.platform)}</b>
                  {leaf(product.category) && <span>{leaf(product.category)}</span>}
                  {product.shop_name && <span>{product.shop_name}</span>}
                  {product.location && <span>{product.location}</span>}
                  {product.rating !== null && <span>★ {product.rating}</span>}
                  {product.growth_percent !== null && <span className={product.growth_percent >= 0 ? "rs-up" : "rs-down"}>{product.growth_percent >= 0 ? "▲" : "▼"} {Math.abs(Math.round(product.growth_percent))}%</span>}
                  {product.commission_percent ? <span>Komisi {product.commission_percent}%</span> : null}
                </p>
                <p className="rs-pills">
                  {product.is_breakout && <i className="rs-pill rs-p-breakout" title={`Skor ${product.breakout_score}`}>Baru Meledak · {product.breakout_score}</i>}
                  {product.is_sweet_spot && <i className="rs-pill rs-p-sweet">Siap Affiliate</i>}
                  {product.is_low_competition && <i className="rs-pill rs-p-sepi" title={`${product.competitor_shops ?? 0} penjual serupa di katalog`}>Pesaing Sepi</i>}
                  {product.seasonal_tag && <i className="rs-pill rs-p-musim">{campaignName[product.seasonal_tag] ?? product.seasonal_tag}</i>}
                  {product.is_risky && <i className="rs-pill rs-p-risk" title={product.risk_reason ?? ""}>Waspada</i>}
                </p>
              </div>
              <div className="rs-num"><small>Harga</small><strong>{rupiah(product.price_idr)}</strong></div>
              <div className="rs-num"><small>Terjual/bln (est)</small><strong>{product.sold_month_est === null ? "–" : idr.format(product.sold_month_est)}</strong></div>
              <div className="rs-num"><small>Omzet/bln (est)</small><strong>{rupiahShort(product.revenue_month_est_idr)}</strong></div>
              <button type="button" className={`rs-star${watch.has(product.id) ? " on" : ""}`} aria-pressed={watch.has(product.id)} aria-label={watch.has(product.id) ? "Hapus dari watchlist" : "Simpan ke watchlist"} onClick={() => toggleWatch(product)}>★</button>
            </article>
          ))}
          <div className="pagination">
            <button className="button-outline" disabled={page === 0} onClick={() => setPage(page - 1)}>← Previous</button>
            <span>Page {page + 1} of {totalPages}</span>
            <button className="button-outline" disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>Next →</button>
          </div>
        </section>

        <section className="admin-card rs-calendar">
          <h3>Kalender musim</h3>
          <ul>
            {campaigns.map((campaign) => {
              const toStart = daysUntil(campaign.starts_on, now);
              const toPeak = daysUntil(campaign.peak_on, now);
              const toEnd = daysUntil(campaign.ends_on, now);
              const status = toEnd < 0 ? "Selesai" : toStart > 0 ? `Mulai ${toStart} hari lagi` : toPeak >= 0 ? `Berlangsung · puncak ${toPeak === 0 ? "hari ini" : `${toPeak} hari lagi`}` : "Berlangsung";
              return (
                <li key={campaign.key} className={toEnd < 0 ? "past" : toStart <= 0 ? "live" : ""}>
                  <strong>{campaign.name}</strong>
                  <span>{campaign.starts_on} sampai {campaign.ends_on}</span>
                  <em>{status}</em>
                </li>
              );
            })}
          </ul>
        </section>

        <Link href="/superadmin" className="panel-back">← Back to CMS</Link>
      </div>
    </main>
  );
}
