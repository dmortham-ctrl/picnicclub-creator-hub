"use client";

import { useState } from "react";
import { ProductList } from "../product-list";
import { useResearch } from "../research-context";

export default function RekomendasiPage() {
  const { nearKeys, nextCampaignDays } = useResearch();
  const [tab, setTab] = useState<"meledak" | "musim">("meledak");

  return (
    <>
      <div className="th-head">
        <h1>Rekomendasi</h1>
        <p>Daftar pendek yang sudah disaring: produk yang baru meledak dan produk yang cocok dengan musim berikutnya.</p>
        <div className="th-tabs" role="tablist" aria-label="Jenis rekomendasi">
          <button type="button" role="tab" aria-selected={tab === "meledak"} className={tab === "meledak" ? "on" : ""} onClick={() => setTab("meledak")}>🚀 Baru Meledak</button>
          <button type="button" role="tab" aria-selected={tab === "musim"} className={tab === "musim" ? "on" : ""} onClick={() => setTab("musim")}>
            📅 Momen Musiman{nextCampaignDays !== null && nextCampaignDays <= 60 ? ` · H-${nextCampaignDays}` : ""}
          </button>
        </div>
      </div>
      {tab === "meledak" ? (
        <ProductList key="meledak" base={(p) => p.is_breakout && !p.is_risky} initialSort="score" csvName="baru-meledak" emptyHint="Belum ada produk dengan skor potensi 60 ke atas." />
      ) : (
        <ProductList key="musim" base={(p) => p.seasonal_tag !== null && nearKeys.has(p.seasonal_tag) && !p.is_risky} initialSort="revenue" csvName="momen-musiman" emptyHint="Belum ada produk yang cocok dengan kampanye yang sedang atau segera berjalan." />
      )}
    </>
  );
}
