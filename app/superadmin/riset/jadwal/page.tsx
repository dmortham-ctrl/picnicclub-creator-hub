"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { daysUntil } from "@/lib/research";
import { toolPlatformLabel } from "@/lib/picnic-tools";
import { STATUSES, angleLabel, contentsToCsv, type ContentRow, type ContentStatus } from "@/lib/riset-konten";
import { useResearch } from "../research-context";
import { useContents } from "../content-store";
import { ContentView, DeleteButton } from "../content-view";
import { CAMPAIGN_ICON, downloadCsv } from "../format";

/** ISO timestamp -> value for <input type="datetime-local"> in the browser's own time zone. */
function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function QueueItem({ row, onUpdate, onRemove }: { row: ContentRow; onUpdate: (id: string, patch: Partial<ContentRow>) => void; onRemove: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const count = (key: "views" | "likes" | "orders", label: string) => (
    <label>
      {label}
      <input
        className="th-input"
        type="number"
        min={0}
        defaultValue={row[key] ?? ""}
        onBlur={(event) => {
          const value = event.target.value === "" ? null : Math.max(0, Math.round(Number(event.target.value)));
          if (value !== row[key]) onUpdate(row.id, { [key]: value });
        }}
      />
    </label>
  );
  const text = (key: "post_url" | "notes", label: string, max: number) => (
    <label className="th-wide">
      {label}
      <input
        className="th-input"
        maxLength={max}
        defaultValue={row[key] ?? ""}
        onBlur={(event) => {
          const value = event.target.value.trim();
          if (value !== (row[key] ?? "")) onUpdate(row.id, { [key]: key === "post_url" && !value ? null : value });
        }}
      />
    </label>
  );

  return (
    <article className={`th-card th-queue s-${row.status}`}>
      <div className="th-picked">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {row.image_url ? <img src={row.image_url} alt="" width={48} height={48} loading="lazy" referrerPolicy="no-referrer" /> : <span className="th-noimg-s" />}
        <span>
          <strong>{row.product_title}</strong>
          <small>{row.persona_name ?? "Tanpa karakter"} · {toolPlatformLabel(row.platform)} · {angleLabel(row.angle)} · {row.duration_sec} dtk</small>
        </span>
      </div>
      <div className="th-queue-controls">
        <select value={row.status} aria-label="Status" onChange={(event) => onUpdate(row.id, { status: event.target.value as ContentStatus })}>
          {STATUSES.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
        </select>
        <input
          className="th-input"
          type="datetime-local"
          aria-label="Jadwal tayang"
          value={toLocalInput(row.scheduled_at)}
          onChange={(event) => onUpdate(row.id, { scheduled_at: event.target.value ? new Date(event.target.value).toISOString() : null })}
        />
        <button type="button" className="th-btn-o th-small" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Tutup naskah" : "Lihat naskah"}</button>
        <DeleteButton onConfirm={() => onRemove(row.id)} />
      </div>
      {row.status === "tayang" && (
        <div className="th-form">
          {text("post_url", "Link postingan", 500)}
          {count("views", "Tayangan")}
          {count("likes", "Suka")}
          {count("orders", "Pesanan")}
          {text("notes", "Catatan (hook atau format yang berhasil)", 1000)}
        </div>
      )}
      {open && <ContentView row={row} />}
    </article>
  );
}

function Queue() {
  const { contents, loadingContents, update, remove } = useContents();
  const [filter, setFilter] = useState<ContentStatus | "">("");
  const shown = useMemo(() => {
    const list = contents.filter((row) => !filter || row.status === filter);
    // Scheduled items first, soonest on top; the rest keep newest-first.
    return [...list].sort((a, b) => (a.scheduled_at ?? "9999").localeCompare(b.scheduled_at ?? "9999"));
  }, [contents, filter]);

  return (
    <>
      <div className="th-queue-bar">
        <div className="th-chips" role="group" aria-label="Status">
          <button type="button" className={filter === "" ? "on" : ""} aria-pressed={filter === ""} onClick={() => setFilter("")}>Semua <span>{contents.length}</span></button>
          {STATUSES.map((status) => (
            <button key={status.value} type="button" className={filter === status.value ? "on" : ""} aria-pressed={filter === status.value} onClick={() => setFilter(status.value)}>
              {status.label} <span>{contents.filter((row) => row.status === status.value).length}</span>
            </button>
          ))}
        </div>
        <button type="button" className="th-btn-o" disabled={shown.length === 0} onClick={() => downloadCsv(`jadwal-konten-${new Date().toISOString().slice(0, 10)}.csv`, contentsToCsv(shown))} title="CSV untuk Excel, Google Sheets, atau Notion">Unduh CSV</button>
      </div>
      <div className="th-sched">
        {shown.map((row) => <QueueItem key={row.id} row={row} onUpdate={update} onRemove={remove} />)}
        {loadingContents && <p className="th-state">Memuat antrean...</p>}
        {!loadingContents && shown.length === 0 && (
          <p className="th-empty">Belum ada konten {filter ? "dengan status ini" : "di antrean"}. <Link href="/superadmin/riset/konten" className="th-link">Buat konten →</Link></p>
        )}
      </div>
      <p className="th-muted">Jadwal ini pengingat produksi. Postingan tetap diunggah manual dari aplikasi masing-masing.</p>
    </>
  );
}

function Seasons() {
  const { campaigns, now, products, loading } = useResearch();
  return (
    <div className="th-sched">
      {campaigns.map((campaign) => {
        const toStart = daysUntil(campaign.starts_on, now);
        const toPeak = daysUntil(campaign.peak_on, now);
        const toEnd = daysUntil(campaign.ends_on, now);
        const state = toEnd < 0 ? "past" : toStart <= 0 ? "live" : "next";
        const label = state === "past" ? "Selesai" : state === "next" ? `Mulai ${toStart} hari lagi` : toPeak >= 0 ? `Berlangsung · puncak ${toPeak === 0 ? "hari ini" : `${toPeak} hari lagi`}` : "Berlangsung";
        const matches = products.filter((p) => p.seasonal_tag === campaign.key).length;
        return (
          <article key={campaign.key} className={`th-card th-camp is-${state}`}>
            <span className="th-camp-i" aria-hidden="true">{CAMPAIGN_ICON[campaign.key] ?? "📅"}</span>
            <div>
              <h3>{campaign.name}</h3>
              <p className="th-muted">{campaign.starts_on} sampai {campaign.ends_on} · puncak {campaign.peak_on}</p>
              <p className="th-muted">{matches} produk cocok di katalog{campaign.keywords?.length ? ` · kata kunci: ${campaign.keywords.slice(0, 5).join(", ")}` : ""}</p>
            </div>
            <em className={`th-status s-${state}`}>{label}</em>
          </article>
        );
      })}
      {loading && campaigns.length === 0 && <p className="th-state">Memuat jadwal...</p>}
      {!loading && campaigns.length === 0 && <p className="th-empty">Belum ada kampanye.</p>}
    </div>
  );
}

export default function JadwalPage() {
  const [tab, setTab] = useState<"antrean" | "musim">("antrean");
  return (
    <>
      <div className="th-head">
        <h1>Jadwal</h1>
        <p>Antrean produksi konten dan kalender musim belanja.</p>
        <div className="th-tabs" role="tablist" aria-label="Jenis jadwal">
          <button type="button" role="tab" aria-selected={tab === "antrean"} className={tab === "antrean" ? "on" : ""} onClick={() => setTab("antrean")}>🎬 Antrean konten</button>
          <button type="button" role="tab" aria-selected={tab === "musim"} className={tab === "musim" ? "on" : ""} onClick={() => setTab("musim")}>📅 Kalender musiman</button>
        </div>
      </div>
      {tab === "antrean" ? <Queue /> : <Seasons />}
    </>
  );
}
