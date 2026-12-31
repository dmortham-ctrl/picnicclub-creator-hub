"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/app/components/brand-logo";
import { ACCOUNT_TYPES, columnsFor, formatValue, LIST_KEYS, pick, RANKING_TYPES, SHOP_DAILY, SHOP_TOTALS, type Column, type Report } from "@/lib/tiktok-shop-reports";
import { CmsSidebar } from "../sidebar";
import { CreatorConnection } from "./creator-connection";

type Status = { missing: string[]; connection: { shop_name: string; shop_region: string | null; refresh_expires_at: string } | null };
type Result = { data: Record<string, unknown>; daily?: Record<string, unknown>; params: Record<string, string> };
type Category = { category_id: string; category_name: string; level: number; is_selectable?: boolean };

const TABS = [
  ["shop", "Performa toko"],
  ["videos", "Video"],
  ["lives", "LIVE"],
  ["products", "Produk"],
  ["best", "Peringkat terlaris"],
  ["keywords", "Kata kunci"],
] as const;
type Tab = (typeof TABS)[number][0];

const BEST = [
  ["best_products", "Produk"],
  ["best_creators", "Affiliator"],
  ["best_videos", "Video"],
  ["best_lives", "LIVE"],
] as const;

const OUTCOMES: Record<string, string> = {
  tersambung: "Toko berhasil disambungkan.",
  ditolak: "Izin tidak diberikan di halaman TikTok.",
  kedaluwarsa: "Sesi sambungan kedaluwarsa. Tekan Hubungkan toko sekali lagi.",
  "bukan-penjual": "Akun yang dipakai bukan akun penjual.",
  "tanpa-toko": "Akun itu tidak punya toko yang bisa dibaca.",
  "belum-diatur": "Kunci aplikasi belum diisi di Vercel.",
  gagal: "Gagal menyambungkan toko. Coba lagi.",
};

async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error ?? `HTTP ${response.status}`);
  return body as T;
}

const reportUrl = (params: Record<string, string>) => `/api/superadmin/tiktok-shop/report?${new URLSearchParams(params)}`;

function Table({ columns, rows }: { columns: Column[]; rows: unknown[] }) {
  if (!rows.length) return <p className="hero-copy">Tidak ada data untuk pilihan ini.</p>;
  return (
    <div className="stat-wrap">
      <table className="tts-table">
        <thead>
          <tr>{columns.map((column) => <th key={column.key} className={column.kind === "money" || column.kind === "number" || column.kind === "percent" ? "n" : undefined}>{column.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {columns.map((column) => {
                const value = pick(row, column.key);
                if (column.kind === "image") {
                  // eslint-disable-next-line @next/next/no-img-element
                  return <td key={column.key}>{typeof value === "string" ? <img src={value} alt="" width={44} height={44} loading="lazy" referrerPolicy="no-referrer" /> : "–"}</td>;
                }
                const numeric = column.kind === "money" || column.kind === "number" || column.kind === "percent";
                return <td key={column.key} className={numeric ? "n" : undefined}>{formatValue(value, column.kind)}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Setup({ missing }: { missing: string[] }) {
  const origin = typeof window === "undefined" ? "https://picnicclub.id" : window.location.origin;
  return (
    <>
      <h3>Langkah menyiapkan</h3>
      <ol className="tts-steps">
        <li>Masuk ke <a href="https://partner.tiktokshop.com/" target="_blank" rel="noopener noreferrer">TikTok Shop Partner Center</a> dengan akun Seller Center, lalu daftar sebagai <strong>Seller Developer</strong>. Toko harus sudah lolos verifikasi (KYC/KYB).</li>
        <li>Buat aplikasi jenis <strong>Custom app</strong> untuk pasar Indonesia.</li>
        <li>Isi <strong>Redirect URL</strong>: <code>{origin}/api/superadmin/tiktok-shop/callback</code></li>
        <li>Aktifkan izin <strong>TikTok Shop Analytics</strong>, <strong>Bestsellers</strong>, dan info toko (shop authorization).</li>
        <li>Selesaikan review pendaftaran, lalu tekan <strong>Publish</strong>.</li>
        <li>Di Vercel, buka Settings → Environment Variables, isi {missing.map((name) => <code key={name}>{name} </code>)} dari halaman aplikasi, lalu Redeploy di menu Deployments.</li>
        <li>Kembali ke halaman ini dan tekan <strong>Hubungkan toko</strong>.</li>
      </ol>
    </>
  );
}

function Reports() {
  const [tab, setTab] = useState<Tab>("shop");
  const [days, setDays] = useState("7");
  const [slot, setSlot] = useState("7D");
  const [best, setBest] = useState<Report>("best_products");
  const [account, setAccount] = useState("ALL");
  const [ranking, setRanking] = useState("TOP_SEARCH");
  const [intent, setIntent] = useState("PRODUCT");
  const [granularity, setGranularity] = useState("WEEK");
  const [categories, setCategories] = useState<Category[]>([]);
  const [latest, setLatest] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const report: Report = tab === "best" ? best : tab;
  const latestRequest = useRef(0);

  // Keyword rankings need a category and the newest date, both given by TikTok.
  useEffect(() => {
    if (tab !== "keywords") return;
    let stale = false;
    setCategories([]);
    setCategory("");
    getJson<Result>(reportUrl({ report: "keyword_options", ranking }))
      .then(({ data }) => {
        if (stale) return;
        const list = ((data?.categories as Category[]) ?? []).filter((item) => item.is_selectable !== false);
        setCategories(list);
        setCategory(list[0]?.category_id ?? "");
        setLatest(String(data?.latest_available_date ?? ""));
        setError(list.length ? "" : "TikTok tidak memberi daftar kategori untuk toko ini.");
      })
      .catch((reason: Error) => !stale && setError(reason.message));
    return () => {
      stale = true;
    };
  }, [tab, ranking]);

  const load = useCallback(() => {
    // A slower, older answer must not replace the one for the current choice.
    const request = ++latestRequest.current;
    setLoading(false);
    const params: Record<string, string> = { report, days, slot, account, ranking, intent, granularity };
    if (report === "keywords") {
      if (!category) return;
      params.category = category;
      params.level = String(categories.find((item) => item.category_id === category)?.level ?? 1);
      if (latest) params.latest = latest;
    }
    if (page) params.page = page;
    setLoading(true);
    setError("");
    setResult(null);
    getJson<Result>(reportUrl(params))
      .then((value) => request === latestRequest.current && setResult(value))
      .catch((reason: Error) => request === latestRequest.current && setError(reason.message))
      .finally(() => request === latestRequest.current && setLoading(false));
  }, [report, days, slot, account, ranking, intent, granularity, category, categories, latest, page]);

  useEffect(load, [load]);

  const data = result?.data;
  const rows = ((LIST_KEYS[report] && data?.[LIST_KEYS[report]!]) as unknown[] | undefined) ?? [];
  const next = typeof data?.next_page_token === "string" ? data.next_page_token : "";
  const total = pick(data, "performance.intervals.0");
  const daily = (pick(result?.daily, "performance.intervals") as unknown[] | undefined) ?? [];
  const reset = (apply: () => void) => {
    setPage("");
    setResult(null);
    apply();
  };

  return (
    <>
      <div className="cms-tabs" role="tablist" aria-label="Laporan TikTok Shop">
        {TABS.map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => reset(() => setTab(key))}>{label}</button>
        ))}
      </div>

      <div className="tts-filters">
        {tab === "best" && (
          <>
            <select value={best} onChange={(event) => reset(() => setBest(event.target.value as Report))} aria-label="Jenis peringkat">
              {BEST.map(([value, label]) => <option key={value} value={value}>Terlaris: {label}</option>)}
            </select>
            <select value={slot} onChange={(event) => reset(() => setSlot(event.target.value))} aria-label="Rentang">
              <option value="1D">1 hari</option>
              <option value="7D">7 hari</option>
              <option value="30D">30 hari</option>
            </select>
          </>
        )}
        {(tab === "shop" || tab === "videos" || tab === "lives" || tab === "products") && (
          <select value={days} onChange={(event) => reset(() => setDays(event.target.value))} aria-label="Rentang tanggal">
            <option value="7">7 hari terakhir</option>
            <option value="28">28 hari terakhir</option>
            <option value="30">30 hari terakhir</option>
          </select>
        )}
        {(tab === "videos" || tab === "lives") && (
          <select value={tab === "lives" && account === "ALL" ? "AFFILIATE_ACCOUNTS" : account} onChange={(event) => reset(() => setAccount(event.target.value))} aria-label="Jenis akun">
            {ACCOUNT_TYPES.filter(([value]) => tab === "videos" || value !== "ALL").map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        )}
        {tab === "keywords" && (
          <>
            <select value={ranking} onChange={(event) => reset(() => setRanking(event.target.value))} aria-label="Jenis kata kunci">
              {RANKING_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <select value={category} onChange={(event) => reset(() => setCategory(event.target.value))} aria-label="Kategori">
              {categories.map((item) => <option key={item.category_id} value={item.category_id}>{item.category_name}</option>)}
            </select>
            <select value={intent} onChange={(event) => reset(() => setIntent(event.target.value))} aria-label="Niat pencarian">
              <option value="PRODUCT">Cari produk</option>
              <option value="CONTENT">Cari konten</option>
            </select>
            {ranking !== "HIGH_POTENTIAL" && (
              <select value={granularity} onChange={(event) => reset(() => setGranularity(event.target.value))} aria-label="Periode">
                <option value="WEEK">Mingguan</option>
                <option value="DAY">Harian</option>
              </select>
            )}
          </>
        )}
        <button type="button" className="button-outline" disabled={loading} onClick={load}>Muat ulang</button>
      </div>

      {loading && <p className="hero-copy">Mengambil data dari TikTok...</p>}
      {error && <p className="cms-message" role="alert">{error}</p>}

      {result && (
        <>
          {typeof data?.latest_available_date === "string" && <p className="stat-hint">Data TikTok tersedia sampai {data.latest_available_date}.</p>}
          {result.params.date && <p className="stat-hint">Peringkat untuk periode yang berakhir {result.params.date}.</p>}
          {report === "shop" ? (
            <>
              <div className="stat-row tts-totals">
                {SHOP_TOTALS.map((item) => (
                  <div key={item.key}><strong>{formatValue(pick(total, item.key), item.kind)}</strong><small>{item.label}</small></div>
                ))}
              </div>
              <Table columns={SHOP_DAILY} rows={daily} />
            </>
          ) : (
            <Table columns={columnsFor(report, rows)} rows={rows} />
          )}
          {(page || next) && (
            <div className="cms-pager">
              <button type="button" disabled={!page} onClick={() => setPage("")}>Ke halaman pertama</button>
              <button type="button" disabled={!next} onClick={() => setPage(next)}>Halaman berikutnya</button>
            </div>
          )}
          <details className="tts-raw">
            <summary>Respons mentah (untuk uji coba)</summary>
            <pre>{JSON.stringify(result, null, 2).slice(0, 20000)}</pre>
          </details>
        </>
      )}
    </>
  );
}

export default function TikTokShopPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [message, setMessage] = useState("");

  const refresh = useCallback(() => {
    getJson<Status>("/api/superadmin/tiktok-shop")
      .then(setStatus)
      .catch((reason: Error) => setMessage(reason.message));
  }, []);

  useEffect(() => {
    const outcome = new URLSearchParams(window.location.search).get("hasil");
    if (outcome) setMessage(OUTCOMES[outcome] ?? "");
    refresh();
  }, [refresh]);

  async function disconnect() {
    if (!window.confirm("Putuskan sambungan toko? Untuk menyambung lagi harus memberi izin ulang.")) return;
    try {
      await getJson("/api/superadmin/tiktok-shop", { method: "DELETE" });
      setMessage("Sambungan toko diputus.");
      refresh();
    } catch (reason) {
      setMessage((reason as Error).message);
    }
  }

  const connection = status?.connection;
  const ready = status !== null && status.missing.length === 0;

  return (
    <main className="admin-wrap cms-shell">
      <CmsSidebar />
      <div className="cms-main">
        <div className="cms-header admin-topbar">
          <BrandLogo href="/superadmin" />
          <Link href="/" className="button-outline">View website ↗</Link>
        </div>
        {message && <p className="cms-message" role="status">{message}</p>}
        <section className="admin-card">
          <div className="eyebrow">Uji coba / TikTok Shop API</div>
          <h2>Analytics dari TikTok Shop.</h2>
          <p className="hero-copy">Performa toko, video, LIVE, dan produk adalah data <strong>toko yang disambungkan</strong>. Peringkat terlaris dan kata kunci adalah data pasar. Halaman ini hanya untuk admin.</p>
          {status === null ? (
            <p className="hero-copy">Memeriksa sambungan...</p>
          ) : (
            <>
              <div className="bulk-toolbar">
                <span>{connection ? `Tersambung ke ${connection.shop_name}${connection.shop_region ? ` (${connection.shop_region})` : ""}, izin berlaku sampai ${new Date(connection.refresh_expires_at).toLocaleDateString("id-ID", { dateStyle: "medium" })}` : "Belum ada toko yang tersambung."}</span>
                <div>
                  {connection && <button type="button" className="button-outline" onClick={disconnect}>Putuskan</button>}
                  {/* A plain link: this is an API route that redirects to TikTok, so it must not be prefetched. */}
                  {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                  {ready && <a className="button-dark" href="/api/superadmin/tiktok-shop/connect">{connection ? "Sambungkan ulang" : "Hubungkan toko"}</a>}
                </div>
              </div>
              {!ready && <Setup missing={status.missing} />}
              {ready && connection && <Reports />}
            </>
          )}
        </section>
        <CreatorConnection />
        <Link href="/superadmin" className="panel-back">← Back to CMS</Link>
      </div>
    </main>
  );
}
