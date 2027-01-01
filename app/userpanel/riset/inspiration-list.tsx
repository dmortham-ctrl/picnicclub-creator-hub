"use client";

import { useEffect, useState, type ReactNode } from "react";
import { pageWindow } from "./filters";
import { countShort, rupiahShort } from "./format";
import { supabase } from "@/lib/supabase";
import { API_CATEGORIES } from "@/lib/tiktok-creator-categories";
import { addDays } from "@/lib/tiktok-shop-reports";
import type { TopCreator, TopKind, TopSlot, TopVideo } from "@/lib/tiktok-top-lists";

const KINDS: { kind: TopKind; label: string }[] = [
  { kind: "videos", label: "Video terlaris" },
  { kind: "creators", label: "Top Creator" },
];
type Period = { slot: TopSlot | "all"; label: string; days: number };
// Every video that was ever in one of the lists, added to daily.
const COLLECTION: Period = { slot: "all", label: "Koleksi", days: 0 };
const PERIODS: Period[] = [
  { slot: "1D", label: "1 hari", days: 1 },
  { slot: "7D", label: "7 hari", days: 7 },
  { slot: "30D", label: "30 hari", days: 30 },
];
// Four small cards in a row on a laptop, two on a phone.
const VIDEO_GRID = { gridTemplateColumns: "repeat(auto-fill, minmax(min(46%, 190px), 1fr))", gap: 12 };
const TWO_LINES = { display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" } as const;
const PAGE_SIZE = 12;
type List = { until: string; items: (TopVideo | TopCreator)[] };
/** A video with the period its figures are for. */
type Collected = Omit<TopVideo, "rank"> & { slot: TopSlot; until: string };
type Collection = { since: string | null; all: number; total: number; categories: Record<string, number>; items: Collected[] };

const inCategory = (item: TopVideo | TopCreator, name: string) => "products" in item && item.products.some((product) => product.category === name);
const date = (day: string) => new Date(`${day}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
const range = (item: { gmv_min: number | null; gmv_max: number | null }) => (item.gmv_min === null ? "–" : `${rupiahShort(item.gmv_min)} – ${rupiahShort(item.gmv_max ?? item.gmv_min)}`);

function Stats({ items }: { items: [string, string][] }) {
  return <dl className="th-stats">{items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}

/**
 * TikTok gives no cover, so the card shows the product. Its player loads on a click only: TikTok stops serving the
 * player to a visitor who loads many of them.
 */
function VideoCard({ video, period, playing, onPlay }: { video: TopVideo; period: string; playing: boolean; onPlay: () => void }) {
  const image = video.products.find((product) => product.image)?.image;
  return (
    <article className="th-card" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 8, alignContent: "start", padding: 8 }}>
      {playing ? (
        <iframe
          src={`https://www.tiktok.com/player/v1/${video.id}?autoplay=1&rel=0&description=0&music_info=0`}
          title={`Video ${video.name}`}
          allow="autoplay; fullscreen; encrypted-media"
          allowFullScreen
          style={{ width: "100%", aspectRatio: "9 / 16", border: 0, borderRadius: 10, background: "#000" }}
        />
      ) : (
        <button type="button" onClick={onPlay} aria-label={`Putar video ${video.name}`} style={{ position: "relative", width: "100%", aspectRatio: "1", padding: 0, border: 0, borderRadius: 10, overflow: "hidden", background: "#14213d", cursor: "pointer" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {image && <img src={image} alt="" loading="lazy" referrerPolicy="no-referrer" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />}
          <span aria-hidden="true" style={{ position: "absolute", inset: 0, margin: "auto", width: 48, height: 48, borderRadius: "50%", background: "#000a", color: "#fff", display: "grid", placeItems: "center", fontSize: 18, paddingLeft: 3 }}>▶</span>
        </button>
      )}
      <a href={`https://www.tiktok.com/@_/video/${video.id}`} target="_blank" rel="noopener noreferrer" className="th-muted" style={{ fontSize: 12 }}>Buka di TikTok ↗</a>
      <strong style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={video.name}>#{video.rank} {video.name}</strong>
      <dl className="th-stats" style={{ gridTemplateColumns: "1fr" }}><div><dt>Omzet {period}</dt><dd style={{ fontSize: 12 }}>{range(video)}</dd></div></dl>
      <p className="th-muted" style={{ margin: 0, fontSize: 12 }}>
        {countShort(video.views)} ditonton · {countShort(video.likes)} suka · {countShort(video.comments)} komentar · {countShort(video.shares)} dibagikan
        {video.published ? ` · tayang ${new Date(video.published * 1000).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}` : ""}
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

/** The creator's photo, or their initial when there is none or its address has expired. */
function Avatar({ creator }: { creator: TopCreator }) {
  const [broken, setBroken] = useState(false);
  const shape = { width: 52, height: 52, borderRadius: "50%", flex: "none" };
  if (!creator.avatar || broken) return <span aria-hidden="true" style={{ ...shape, display: "grid", placeItems: "center", background: "#e8e6fb", color: "#4338ca", fontWeight: 700, fontSize: 20 }}>{[...creator.name][0]?.toUpperCase()}</span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={creator.avatar} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} style={{ ...shape, objectFit: "cover" }} />;
}

function CreatorCard({ creator }: { creator: TopCreator }) {
  return (
    <article className="th-card" style={{ display: "grid", gap: 10, alignContent: "start" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Avatar creator={creator} />
        <div style={{ minWidth: 0, overflowWrap: "anywhere" }}>
          <strong>#{creator.rank} {creator.name}</strong>
          {creator.username && <p className="th-muted" style={{ margin: 0 }}>@{creator.username}</p>}
        </div>
      </div>
      <Stats items={[["Kisaran omzet", range(creator)], ["Pengikut", countShort(creator.followers)], ["Total suka", countShort(creator.likes)]]} />
      {creator.username && <a className="th-btn" href={`https://www.tiktok.com/@${creator.username}`} target="_blank" rel="noopener noreferrer">Lihat profil</a>}
    </article>
  );
}

/** Best selling videos and affiliate creators of TikTok Shop Indonesia, for ideas. */
export function InspirationList({ header }: { header?: ReactNode }) {
  const [kind, setKind] = useState<TopKind>("videos");
  const [period, setPeriod] = useState<Period>(PERIODS[1]);
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(0);
  const [playing, setPlaying] = useState("");
  // undefined while loading, null when the list has not been saved yet.
  const [list, setList] = useState<List | null | undefined>();
  const [collection, setCollection] = useState<Collection | undefined>();
  const [error, setError] = useState("");
  const collected = period.slot === "all";

  useEffect(() => {
    if (!supabase || collected) return;
    let current = true;
    setList(undefined);
    setError("");
    supabase.from("tiktok_top_list").select("until,items").eq("kind", kind).eq("slot", period.slot).maybeSingle().then(({ data, error: failure }) => {
      if (!current) return;
      if (failure) setError("Gagal memuat data. Coba lagi.");
      else setList(data as List | null);
    });
    return () => {
      current = false;
    };
  }, [kind, period, collected]);

  // The collection keeps growing, so the database hands it out page by page.
  useEffect(() => {
    if (!supabase || !collected) return;
    let current = true;
    setError("");
    supabase.rpc("tiktok_video_collection", { p_category: category, p_page: page }).then(({ data, error: failure }) => {
      if (!current) return;
      if (failure) setError("Gagal memuat data. Coba lagi.");
      else setCollection(data as Collection);
    });
    return () => {
      current = false;
    };
  }, [collected, category, page]);

  function choose(next: { kind?: TopKind; period?: Period; category?: string }) {
    setPage(0);
    setPlaying("");
    if (next.kind) {
      setList(undefined);
      setKind(next.kind);
      // TikTok gives creators no category, and only videos are collected.
      setCategory("");
      if (next.kind === "creators" && collected) setPeriod(PERIODS[1]);
    }
    if (next.period) setPeriod(next.period);
    if (next.category !== undefined) setCategory(next.category);
  }

  const all = list?.items ?? [];
  // Only categories with a video, most videos first. A video selling from two categories is in both.
  const countOf = (name: string) => (collected ? (collection?.categories[name] ?? 0) : all.filter((video) => inCategory(video, name)).length);
  const categories = API_CATEGORIES.map((item) => ({ ...item, count: countOf(item.name) })).filter((item) => item.count > 0 || item.name === category).sort((a, b) => b.count - a.count);
  const items = category ? all.filter((item) => inCategory(item, category)) : all;
  const total = collected ? (collection?.total ?? 0) : items.length;
  const pages = Math.ceil(total / PAGE_SIZE);
  const loading = collected ? !collection : list === undefined;

  let count = "Memuat...";
  if (!loading && collected) count = `${total} video${collection!.since ? `, dikumpulkan sejak ${date(collection!.since)}` : ""}`;
  else if (!loading && !list) count = "Daftar ini belum diambil. Coba lagi nanti.";
  else if (!loading) count = `${total} ${kind === "videos" ? "video" : "kreator"}, ${period.days > 1 ? `${date(addDays(list!.until, 1 - period.days))} – ` : ""}${date(list!.until)}`;

  return (
    <>
      <section className="th-card th-filters">
        {header}
        <p className="th-muted th-kwintro">
          {collected
            ? "Semua video yang pernah masuk daftar terlaris, bertambah otomatis setiap hari. Urut dari omzet tertinggi yang tercatat; angka tiap video berlaku untuk periode yang tertulis di kartunya."
            : "Video dan kreator afiliasi dengan penjualan tertinggi di TikTok Shop Indonesia, diperbarui otomatis setiap hari. TikTok hanya memberi kisaran omzet, dan angka video dihitung selama periode yang dipilih."}
        </p>
        <div className="th-seg" role="group" aria-label="Jenis">
          {KINDS.map((item) => <button key={item.kind} type="button" className={item.kind === kind ? "on" : ""} aria-pressed={item.kind === kind} onClick={() => item.kind !== kind && choose({ kind: item.kind })}>{item.label}</button>)}
        </div>
        <div className="th-seg" role="group" aria-label="Periode">
          {(kind === "videos" ? [...PERIODS, COLLECTION] : PERIODS).map((item) => <button key={item.slot} type="button" className={item === period ? "on" : ""} aria-pressed={item === period} onClick={() => choose({ period: item })}>{item.label}</button>)}
        </div>
        {kind === "videos" && categories.length > 0 && (
          <div className="th-cats" role="group" aria-label="Kategori">
            <span className="th-label">Kategori</span>
            {[{ name: "", title: "Semua", count: collected ? (collection?.all ?? 0) : all.length }, ...categories].map((item) => (
              <button key={item.name} type="button" className={item.name === category ? "on" : ""} aria-pressed={item.name === category} onClick={() => choose({ category: item.name })}>{item.title} <small>{item.count}</small></button>
            ))}
          </div>
        )}
      </section>
      {error ? <p className="th-note" role="alert">{error}</p> : <p className="th-count" role="status">{count}</p>}
      <div className="th-grid" style={kind === "videos" ? VIDEO_GRID : undefined}>
        {collected
          ? (collection?.items ?? []).map((item, index) => <VideoCard key={item.id} video={{ ...item, rank: page * PAGE_SIZE + index + 1 }} period={`${parseInt(item.slot)} hari s.d. ${date(item.until)}`} playing={playing === item.id} onPlay={() => setPlaying(item.id)} />)
          : items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((item) => ("products" in item ? <VideoCard key={item.id} video={item} period={period.label} playing={playing === item.id} onPlay={() => setPlaying(item.id)} /> : <CreatorCard key={`${item.rank}-${item.name}`} creator={item} />))}
      </div>
      {pages > 1 && (
        <nav className="th-pages" aria-label="Halaman">
          {pageWindow(page, pages).map((item, index) => (item === "gap" ? <span key={`g${index}`}>…</span> : <button key={item} type="button" className={item === page ? "on" : ""} aria-current={item === page ? "page" : undefined} onClick={() => { setPage(item); setPlaying(""); }}>{item + 1}</button>))}
        </nav>
      )}
    </>
  );
}
