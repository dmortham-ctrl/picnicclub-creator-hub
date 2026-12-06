"use client";

import { daysUntil } from "@/lib/research";
import { useResearch } from "../research-context";
import { CAMPAIGN_ICON } from "../format";

export default function JadwalPage() {
  const { campaigns, now, products, loading } = useResearch();
  return (
    <>
      <div className="th-head">
        <h1>Jadwal</h1>
        <p>Kalender kampanye dan musim belanja. Siapkan produk dan konten sebelum kampanye mulai.</p>
      </div>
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
      <p className="th-muted">Penjadwalan posting otomatis menyusul di tahap berikutnya.</p>
    </>
  );
}
