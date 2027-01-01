"use client";

import { useEffect, useState } from "react";
import { countShort, rupiahShort } from "@/app/userpanel/riset/format";
import { supabase } from "@/lib/supabase";
import { API_CATEGORIES } from "@/lib/tiktok-creator-categories";
import { addDays } from "@/lib/tiktok-shop-reports";
import type { TopCreator, TopKind, TopSlot, TopVideo } from "@/lib/tiktok-top-lists";

const KINDS: { kind: TopKind; label: string }[] = [
  { kind: "videos", label: "Video terlaris" },
  { kind: "creators", label: "Kreator terlaris" },
];
const PERIODS: { slot: TopSlot; label: string; days: number }[] = [
  { slot: "1D", label: "1 hari", days: 1 },
  { slot: "7D", label: "7 hari", days: 7 },
  { slot: "30D", label: "30 hari", days: 30 },
];
// Four small cards in a row on a laptop, two on a phone.
const VIDEO_GRID = { gridTemplateColumns: "repeat(auto-fill, minmax(min(46%, 190px), 1fr))", gap: 12 };
const TWO_LINES = { display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" } as const;
// Every video card holds TikTok's own player, so only a handful are on the page at a time.
const PAGE_SIZE = 12;
type List = { until: string; items: (TopVideo | TopCreator)[] };

const inCategory = (item: TopVideo | TopCreator, name: string) => "products" in item && item.products.some((product) => product.category === name);
const date = (day: string) => new Date(`${day}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
const range = (item: { gmv_min: number | null; gmv_max: number | null }) => (item.gmv_min === null ? "–" : `${rupiahShort(item.gmv_min)} – ${rupiahShort(item.gmv_max ?? item.gmv_min)}`);

function Stats({ items }: { items: [string, string][] }) {
  return <dl className="th-stats">{items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}

function VideoCard({ video }: { video: TopVideo }) {
  return (
    <article className="th-card" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 8, alignContent: "start", padding: 8 }}>
      <iframe
        src={`https://www.tiktok.com/player/v1/${video.id}?rel=0&description=0&music_info=0`}
        title={`Video ${video.name}`}
        loading="lazy"
        allow="fullscreen; encrypted-media"
        allowFullScreen
        style={{ width: "100%", aspectRatio: "9 / 16", border: 0, borderRadius: 10, background: "#000" }}
      />
      <strong style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={video.name}>#{video.rank} {video.name}</strong>
      <dl className="th-stats" style={{ gridTemplateColumns: "1fr" }}><div><dt>Kisaran omzet</dt><dd style={{ fontSize: 12 }}>{range(video)}</dd></div></dl>
      <p className="th-muted" style={{ margin: 0, fontSize: 12 }}>
        {countShort(video.views)} ditonton · {countShort(video.likes)} suka · {countShort(video.comments)} komentar · {countShort(video.shares)} dibagikan
        {video.published ? ` · ${new Date(video.published * 1000).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}` : ""}
      </p>
      {video.products.slice(0, 2).map((product) => (
        <a key={product.id} href={`https://shop.tiktok.com/view/product/${product.id}?region=ID`} target="_blank" rel="noopener noreferrer" title={product.name} style={{ ...TWO_LINES, fontSize: 12, textDecoration: "underline" }}>
          {product.name || "Lihat produk"}
        </a>
      ))}
      {video.products.length > 2 && <span className="th-muted" style={{ fontSize: 12 }}>+{video.products.length - 2} produk lain</span>}
    </article>
  );
}

function CreatorCard({ creator }: { creator: TopCreator }) {
  return (
    <article className="th-card" style={{ display: "grid", gap: 10, alignContent: "start" }}>
      <div>
        <strong>#{creator.rank} {creator.name}</strong>
        {creator.username && <p className="th-muted" style={{ margin: 0 }}>@{creator.username}</p>}
      </div>
      <Stats items={[["Kisaran omzet", range(creator)], ["Pengikut", countShort(creator.followers)], ["Total suka", countShort(creator.likes)]]} />
      {creator.username && <a className="th-btn" href={`https://www.tiktok.com/@${creator.username}`} target="_blank" rel="noopener noreferrer">Lihat profil</a>}
    </article>
  );
}

/** Best selling videos and affiliate creators of TikTok Shop Indonesia, for ideas. */
export function Inspiration() {
  const [kind, setKind] = useState<TopKind>("videos");
  const [period, setPeriod] = useState(PERIODS[1]);
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(0);
  // undefined while loading, null when the list has not been saved yet.
  const [list, setList] = useState<List | null | undefined>();
  const [error, setError] = useState("");

  useEffect(() => {
    if (!supabase) return;
    let current = true;
    setList(undefined);
    setError("");
    setPage(0);
    supabase.from("tiktok_top_list").select("until,items").eq("kind", kind).eq("slot", period.slot).maybeSingle().then(({ data, error: failure }) => {
      if (!current) return;
      if (failure) setError("Gagal memuat data. Coba lagi.");
      else setList(data as List | null);
    });
    return () => {
      current = false;
    };
  }, [kind, period]);

  const all = list?.items ?? [];
  // Only categories with a video in this list, most videos first. A video selling from two categories is in both.
  const categories = API_CATEGORIES.map((item) => ({ ...item, count: all.filter((video) => inCategory(video, item.name)).length })).filter((item) => item.count > 0).sort((a, b) => b.count - a.count);
  const chosen = categories.find((item) => item.name === category);
  const items = chosen ? all.filter((item) => inCategory(item, chosen.name)) : all;
  const pages = Math.ceil(items.length / PAGE_SIZE);
  const shown = items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <>
      <section className="th-card th-filters">
        <p className="th-muted th-kwintro">Video dan kreator afiliasi dengan penjualan tertinggi di TikTok Shop Indonesia, diperbarui otomatis setiap hari. TikTok hanya memberi kisaran omzet.</p>
        <div className="th-seg" role="group" aria-label="Jenis">
          {KINDS.map((item) => <button key={item.kind} type="button" className={item.kind === kind ? "on" : ""} aria-pressed={item.kind === kind} onClick={() => { setList(undefined); setKind(item.kind); }}>{item.label}</button>)}
        </div>
        <div className="th-seg" role="group" aria-label="Periode">
          {PERIODS.map((item) => <button key={item.slot} type="button" className={item === period ? "on" : ""} aria-pressed={item === period} onClick={() => setPeriod(item)}>{item.label}</button>)}
        </div>
        {categories.length > 0 && (
          <div className="th-cats" role="group" aria-label="Kategori">
            <span className="th-label">Kategori</span>
            {[{ name: "", title: "Semua", count: all.length }, ...categories].map((item) => (
              <button key={item.name} type="button" className={item.name === (chosen?.name ?? "") ? "on" : ""} aria-pressed={item.name === (chosen?.name ?? "")} onClick={() => { setCategory(item.name); setPage(0); }}>{item.title} <small>{item.count}</small></button>
            ))}
          </div>
        )}
      </section>
      {error ? (
        <p className="th-note" role="alert">{error}</p>
      ) : (
        <p className="th-count" role="status">
          {list === undefined ? "Memuat..." : list === null ? "Daftar ini belum diambil. Coba lagi nanti." : `${items.length} ${kind === "videos" ? "video" : "kreator"}, ${period.days > 1 ? `${date(addDays(list.until, 1 - period.days))} – ` : ""}${date(list.until)}`}
        </p>
      )}
      <div className="th-grid" style={kind === "videos" ? VIDEO_GRID : undefined}>
        {shown.map((item) => ("products" in item ? <VideoCard key={item.id} video={item} /> : <CreatorCard key={`${item.rank}-${item.name}`} creator={item} />))}
      </div>
      {pages > 1 && (
        <nav className="th-pages" aria-label="Halaman">
          {Array.from({ length: pages }, (_, index) => <button key={index} type="button" className={index === page ? "on" : ""} aria-current={index === page ? "page" : undefined} onClick={() => setPage(index)}>{index + 1}</button>)}
        </nav>
      )}
    </>
  );
}
