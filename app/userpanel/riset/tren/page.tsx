"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { TREND_REFRESH_DAYS, TREND_SEGMENTS, type TrendHashtag, type TrendRow, type TrendVideo } from "@/lib/riset-tren";
import { useResearch } from "../research-context";
import { CopyButton } from "../content-view";
import { countShort, timeAgo } from "../format";

const DIRECTION = { up: "▲ naik", down: "▼ turun", stable: "– stabil" } as const;

function Cover({ src }: { src: string | null }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) return <span className="th-noimg">Tanpa gambar</span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />;
}

export default function TrenPage() {
  const { setFlash } = useResearch();
  const [rows, setRows] = useState<TrendRow[] | null>(null);
  const [segment, setSegment] = useState<string>(TREND_SEGMENTS[0].key);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    supabase
      .from("research_trends")
      .select("kind,segment,items,fetched_at")
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) setFlash(error.message);
        setRows((data as TrendRow[]) ?? []);
      });
    return () => {
      alive = false;
    };
  }, [setFlash]);

  const find = (kind: string) => rows?.find((row) => row.kind === kind && row.segment === segment);
  const hashtagRow = find("hashtag");
  const videoRow = find("video");
  const hashtags = (hashtagRow?.items ?? []) as TrendHashtag[];
  const videos = (videoRow?.items ?? []) as TrendVideo[];
  const updated = hashtagRow?.fetched_at ?? videoRow?.fetched_at;

  return (
    <>
      <div className="th-head">
        <h1>Tren minggu ini</h1>
        <p>
          Hashtag dan video organik teratas di TikTok Indonesia dalam 7 hari terakhir, dari TikTok Creative Center. Diperbarui otomatis tiap {TREND_REFRESH_DAYS} hari
          {updated ? `, terakhir ${timeAgo(updated)}` : ""}.
        </p>
      </div>
      <div className="th-chips" role="group" aria-label="Kategori tren">
        {TREND_SEGMENTS.map((item) => (
          <button key={item.key} type="button" className={segment === item.key ? "on" : ""} aria-pressed={segment === item.key} onClick={() => setSegment(item.key)}>{item.label}</button>
        ))}
      </div>

      {rows === null && <p className="th-state">Memuat tren...</p>}
      {rows !== null && hashtags.length === 0 && videos.length === 0 && <p className="th-empty">Belum ada data tren untuk kategori ini. Akan terisi pada pengambilan otomatis berikutnya (03.00 WIB).</p>}

      {hashtags.length > 0 && (
        <section className="th-card">
          <div className="th-trend-head">
            <h3>Hashtag ramai</h3>
            <CopyButton label="Salin 10 teratas" text={hashtags.slice(0, 10).map((item) => `#${item.tag}`).join(" ")} />
          </div>
          <ol className="th-tags">
            {hashtags.map((item) => (
              <li key={item.tag}>
                <b>{item.rank}</b>
                <span>
                  <a href={item.url} target="_blank" rel="noopener noreferrer">#{item.tag}</a>
                  <small>{countShort(item.posts)} postingan · {countShort(item.views)} tayangan</small>
                </span>
                <em className={`th-dir ${item.direction}`}>{DIRECTION[item.direction]}</em>
              </li>
            ))}
          </ol>
          <p className="th-muted">Pakai hanya hashtag yang nyambung dengan isi videomu.</p>
        </section>
      )}

      {videos.length > 0 && (
        <section className="th-card">
          <div className="th-trend-head"><h3>Video organik teratas</h3></div>
          <div className="th-videos">
            {videos.map((video) => (
              <a key={video.url} className="th-video" href={video.url} target="_blank" rel="noopener noreferrer">
                <Cover src={video.cover} />
                <p>{video.title || "Tanpa caption"}</p>
                <small>
                  {video.handle}
                  <br />
                  {countShort(video.views)} tayangan organik minggu ini
                  {video.engagement_percent === null ? "" : ` · interaksi ${String(video.engagement_percent).replace(".", ",")}%`}
                </small>
              </a>
            ))}
          </div>
          <p className="th-muted">Tonton untuk mempelajari pembukaan dan formatnya. Jangan mengunggah ulang video milik orang lain.</p>
        </section>
      )}
    </>
  );
}
