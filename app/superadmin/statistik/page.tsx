"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { MAX_USD_PER_CREATOR, STATS_BATCH, STATS_REFRESH_DAYS, WINDOW_DAYS, handlesByProfile, type CreatorStat, type Handles, type LinkRow, type StatPlatform } from "@/lib/creator-stats";
import { BrandLogo } from "@/app/components/brand-logo";
import { CmsSidebar } from "../sidebar";
import { AccountChecker } from "./account-checker";
import { SalesDialog } from "./sales-dialog";

type Creator = { id: string; username: string; display_name: string; category: string | null; level: string | null; handles: Handles; tiktok?: CreatorStat; instagram?: CreatorStat };
type SortKey = "tt_followers" | "tt_views" | "tt_engagement" | "ig_followers" | "ig_engagement" | "name";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "tt_views", label: "Tayangan TikTok" },
  { key: "tt_followers", label: "Followers TikTok" },
  { key: "tt_engagement", label: "Interaksi TikTok" },
  { key: "ig_followers", label: "Followers Instagram" },
  { key: "ig_engagement", label: "Interaksi Instagram" },
  { key: "name", label: "Nama" },
];
const SORT_VALUE: Record<Exclude<SortKey, "name">, (c: Creator) => number | null | undefined> = {
  tt_followers: (c) => c.tiktok?.followers,
  tt_views: (c) => c.tiktok?.median_views,
  tt_engagement: (c) => c.tiktok?.engagement_percent,
  ig_followers: (c) => c.instagram?.followers,
  ig_engagement: (c) => c.instagram?.engagement_percent,
};

const number = new Intl.NumberFormat("id-ID");
const show = (value: number | null | undefined) => (value === null || value === undefined ? "–" : number.format(value));
const showPercent = (value: number | null | undefined) => (value === null || value === undefined ? "–" : `${number.format(value)}%`);
const profileUrl = (platform: StatPlatform, handle: string) => (platform === "tiktok" ? `https://www.tiktok.com/@${handle}` : `https://www.instagram.com/${handle}/`);

/** Reads a whole table past the 1000-row cap. */
async function readAll<T>(table: string, columns: string, order: string): Promise<T[]> {
  if (!supabase) return [];
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from(table).select(columns).order(order).range(from, from + 999);
    if (error) throw new Error(error.message);
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < 1000) return rows;
  }
}

const stale = (creator: Creator) =>
  (["tiktok", "instagram"] as const).some((platform) => {
    const handle = creator.handles[platform];
    const stat = creator[platform];
    return !!handle && (!stat || stat.handle !== handle || stat.window_days !== WINDOW_DAYS || Date.now() - new Date(stat.fetched_at).getTime() >= STATS_REFRESH_DAYS * 86_400_000);
  });

export default function CreatorStatsPage() {
  const [creators, setCreators] = useState<Creator[] | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState<SortKey>("tt_views");
  const [progress, setProgress] = useState("");
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState<"terdaftar" | "lain">("terdaftar");
  const [draft, setDraft] = useState("");
  const [salesFor, setSalesFor] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [profiles, links, stats] = await Promise.all([
        readAll<Omit<Creator, "handles">>("profiles", "id,username,display_name,category,level", "id"),
        readAll<LinkRow>("profile_links", "profile_id,url,block_type,content", "sort_order"),
        readAll<CreatorStat>("creator_stats", "profile_id,platform,handle,followers,median_views,engagement_percent,posts_counted,note,fetched_at,window_days", "profile_id"),
      ]);
      const handles = handlesByProfile(links);
      setCreators(
        profiles
          .filter((profile) => handles.has(profile.id))
          .map((profile) => {
            const own = handles.get(profile.id)!;
            const stat = (platform: StatPlatform) => stats.find((row) => row.profile_id === profile.id && row.platform === platform && row.handle === own[platform]);
            return { ...profile, handles: own, tiktok: stat("tiktok"), instagram: stat("instagram") };
          }),
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Gagal memuat data.");
      setCreators([]);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const categories = useMemo(() => [...new Set((creators ?? []).map((c) => c.category).filter((c): c is string => !!c))].sort(), [creators]);
  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = (creators ?? []).filter(
      (c) => (category === "all" || c.category === category) && (!term || `${c.display_name} ${c.username} ${c.handles.tiktok ?? ""} ${c.handles.instagram ?? ""}`.toLowerCase().includes(term)),
    );
    return list.sort((a, b) => (sort === "name" ? a.display_name.localeCompare(b.display_name) : (SORT_VALUE[sort](b) ?? -1) - (SORT_VALUE[sort](a) ?? -1)));
  }, [creators, search, category, sort]);
  const due = shown.filter(stale);

  async function refresh() {
    setMessage("");
    const failed = new Set<string>();
    for (let from = 0; from < due.length; from += STATS_BATCH) {
      setProgress(`Mengambil ${Math.min(from + STATS_BATCH, due.length)} dari ${due.length} kreator...`);
      try {
        const response = await fetch("/api/creator-stats", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ profile_ids: due.slice(from, from + STATS_BATCH).map((c) => c.id) }) });
        const body = (await response.json().catch(() => null)) as { failed?: string[]; error?: string } | null;
        if (!response.ok) throw new Error(body?.error ?? `Gagal (${response.status}).`);
        body?.failed?.forEach((platform) => failed.add(platform));
      } catch (error) {
        setMessage(`Berhenti: ${error instanceof Error ? error.message : "gagal mengambil data."}`);
        break;
      }
      await load();
    }
    setProgress("");
    if (failed.size) setMessage(`Sebagian ${[...failed].join(" dan ")} gagal diambil. Klik Perbarui sekali lagi.`);
  }

  function download() {
    const cell = (value: string | number | null | undefined) => {
      let text = value === null || value === undefined ? "" : String(value);
      if (/^[=+\-@]/.test(text)) text = `'${text}`;
      return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    const header = ["Nama", "Halaman", "Kategori", "Level", "TikTok", "Followers TikTok", "Tayangan tengah", "Interaksi TikTok %", "Instagram", "Followers Instagram", "Interaksi Instagram %"];
    const lines = shown.map((c) =>
      [c.display_name, `picnicclub.id/@${c.username}`, c.category, c.level, c.handles.tiktok, c.tiktok?.followers, c.tiktok?.median_views, c.tiktok?.engagement_percent, c.handles.instagram, c.instagram?.followers, c.instagram?.engagement_percent].map(cell).join(","),
    );
    const url = URL.createObjectURL(new Blob([`﻿${[header.join(","), ...lines].join("\n")}`], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `statistik-kreator-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const account = (creator: Creator, platform: StatPlatform) => {
    const handle = creator.handles[platform];
    if (!handle) return <span className="stat-none">–</span>;
    const stat = creator[platform];
    return (
      <>
        <a href={profileUrl(platform, handle)} target="_blank" rel="noopener noreferrer">@{handle}</a>
        {platform === "tiktok" && <button type="button" className="stat-remove stat-sales-link" onClick={() => setSalesFor(handle)}>Harga & penjualan</button>}
        {!stat ? <small>Belum diambil</small> : stat.window_days !== WINDOW_DAYS ? <small>Angka lama, perlu diperbarui</small> : stat.note ? <small>{stat.note}</small> : null}
      </>
    );
  };

  return (
    <main className="admin-wrap cms-shell">
      <CmsSidebar />
      <div className="cms-main">
        <div className="cms-header admin-topbar">
          <BrandLogo href="/superadmin" />
          <Link href="/" className="button-outline">View website ↗</Link>
        </div>
        {message && <p className="cms-message">{message}</p>}
        <section className="admin-card">
          <div className="eyebrow">Creators / statistik</div>
          <h2>Siapa yang cocok untuk brand.</h2>
          <p className="hero-copy">
            {tab === "terdaftar" ? "Akun diambil dari link TikTok dan Instagram di halaman profil kreator. " : "Isi username siapa saja, orangnya tidak perlu mendaftar. "}
            Angka dihitung dari unggahan <strong>30 hari terakhir</strong>. <strong>Tayangan tengah</strong> adalah nilai tengah tayangan per video, jadi satu video viral tidak menggelembungkan angka. Video TikTok 2 hari terakhir belum dihitung karena tayangannya masih bertambah. Interaksi TikTok dihitung terhadap tayangan, Instagram terhadap followers.
          </p>
          <div className="stat-tabs">
            <button type="button" aria-pressed={tab === "terdaftar"} className={tab === "terdaftar" ? "button-dark" : "button-outline"} onClick={() => setTab("terdaftar")}>Kreator terdaftar</button>
            <button type="button" aria-pressed={tab === "lain"} className={tab === "lain" ? "button-dark" : "button-outline"} onClick={() => setTab("lain")}>Cek akun lain</button>
          </div>
          {tab === "lain" ? <AccountChecker initial={draft} onSales={setSalesFor} /> : <>
          <div className="creator-toolbar">
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama atau username..." aria-label="Cari kreator" />
            <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Kategori">
              <option value="all">Semua kategori</option>
              {categories.map((item) => <option key={item}>{item}</option>)}
            </select>
            <select value={sort} onChange={(event) => setSort(event.target.value as SortKey)} aria-label="Urutkan">
              {SORTS.map((item) => <option key={item.key} value={item.key}>Urutkan: {item.label}</option>)}
            </select>
          </div>
          <div className="bulk-toolbar">
            <span>{creators === null ? "Memuat..." : `${shown.length} kreator punya akun terhubung`}</span>
            <div>
              <button type="button" className="button-outline" disabled={shown.length === 0} onClick={download}>Unduh CSV</button>
              <button type="button" className="button-dark" disabled={!!progress || due.length === 0} onClick={refresh} title="Biaya Apify paling banyak; biasanya lebih murah">
                {progress || (due.length ? `Perbarui ${due.length} kreator (maks. US$${(due.length * MAX_USD_PER_CREATOR).toFixed(2)})` : "Semua sudah terbaru")}
              </button>
            </div>
          </div>
          <div className="stat-wrap">
            <table className="stat-table">
              <thead>
                <tr><th>Kreator</th><th>TikTok</th><th>Followers</th><th>Tayangan tengah</th><th>Interaksi</th><th>Instagram</th><th>Followers</th><th>Interaksi</th></tr>
              </thead>
              <tbody>
                {shown.map((c) => (
                  <tr key={c.id}>
                    <td><a href={`/@${c.username}`} target="_blank" rel="noopener noreferrer"><strong>{c.display_name}</strong></a><small>{c.category ?? "–"}{c.level ? ` · ${c.level}` : ""}</small></td>
                    <td>{account(c, "tiktok")}</td>
                    <td className="n">{show(c.tiktok?.followers)}</td>
                    <td className="n">{show(c.tiktok?.median_views)}</td>
                    <td className="n">{showPercent(c.tiktok?.engagement_percent)}</td>
                    <td>{account(c, "instagram")}</td>
                    <td className="n">{show(c.instagram?.followers)}</td>
                    <td className="n">{showPercent(c.instagram?.engagement_percent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {creators !== null && shown.length === 0 && (
            <p className="hero-copy">
              Tidak ada kreator terdaftar yang cocok.{" "}
              {search.trim() && <button type="button" className="button-outline" onClick={() => { setDraft(search.trim()); setTab("lain"); }}>Cek “{search.trim()}” sebagai akun lain</button>}
            </p>
          )}
          </>}
        </section>
        <Link href="/superadmin" className="panel-back">← Back to CMS</Link>
        {salesFor && <SalesDialog key={salesFor} handle={salesFor} onClose={() => setSalesFor(null)} />}
      </div>
    </main>
  );
}
