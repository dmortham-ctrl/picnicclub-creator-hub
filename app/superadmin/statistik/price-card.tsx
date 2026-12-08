"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { WINDOW_DAYS } from "@/lib/creator-stats";
import { BASE_FEE, GMV_SHARE, PER_VIEW, ratePackages, ratePrice } from "@/lib/rate-card";

const number = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });
const rp = (value: number) => `Rp${number.format(value)}`;

/** Suggested price from the 30-day views and GMV. GMV can be typed from the creator's affiliate dashboard. */
export function PriceCard({ handle, estimateJuta }: { handle: string; estimateJuta: number | null }) {
  const [measuredViews, setMeasuredViews] = useState<number | null>(null);
  const [savedGmv, setSavedGmv] = useState<number | null>(null);
  // Null means "not typed": show what is on record.
  const [viewsText, setViewsText] = useState<string | null>(null);
  const [gmvText, setGmvText] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let current = true;
    (async () => {
      if (!supabase) return;
      const read = (table: "account_checks" | "creator_stats") =>
        supabase!.from(table).select("median_views,fetched_at").eq("platform", "tiktok").eq("handle", handle).eq("window_days", WINDOW_DAYS).not("median_views", "is", null).order("fetched_at", { ascending: false }).limit(1);
      const [checked, registered, rate] = await Promise.all([read("account_checks"), read("creator_stats"), supabase.from("account_rates").select("gmv_juta").eq("handle", handle).maybeSingle()]);
      if (!current) return;
      const newest = [...(checked.data ?? []), ...(registered.data ?? [])].sort((a, b) => b.fetched_at.localeCompare(a.fetched_at))[0];
      setMeasuredViews(newest?.median_views ?? null);
      setSavedGmv(rate.data ? Number(rate.data.gmv_juta) : null);
    })();
    return () => {
      current = false;
    };
  }, [handle]);

  const viewsValue = viewsText ?? (measuredViews === null ? "" : String(measuredViews));
  const onRecord = savedGmv ?? (estimateJuta === null ? null : Math.round(estimateJuta));
  const gmvValue = gmvText ?? (onRecord === null ? "" : String(onRecord));
  const views = Math.max(0, Number(viewsValue) || 0);
  const gmvJuta = Math.max(0, Number(gmvValue) || 0);
  const result = ratePrice(views, gmvJuta * 1_000_000);
  const packages = ratePackages(result.price);
  const source = gmvText !== null ? "angka yang Anda ketik" : savedGmv !== null ? "angka yang Anda simpan" : estimateJuta !== null ? "perkiraan dari 25 video terlaris" : null;

  async function save() {
    if (!supabase) return;
    setMessage("");
    const { error } =
      gmvText?.trim() === ""
        ? await supabase.from("account_rates").delete().eq("handle", handle)
        : await supabase.from("account_rates").upsert({ handle, gmv_juta: gmvJuta, updated_at: new Date().toISOString() });
    if (error) return setMessage("Gagal menyimpan GMV.");
    setSavedGmv(gmvText?.trim() === "" ? null : gmvJuta);
    setGmvText(null);
    setMessage("GMV tersimpan.");
  }

  return (
    <section className="stat-price">
      <h4>Saran harga</h4>
      <div className="stat-price-inputs">
        <label>
          Tayangan tengah (30 hari)
          <input type="number" min="0" inputMode="numeric" value={viewsValue} onChange={(event) => setViewsText(event.target.value)} placeholder="Belum ada" />
        </label>
        <label>
          GMV 30 hari (juta rupiah)
          <input type="number" min="0" step="any" inputMode="decimal" value={gmvValue} onChange={(event) => setGmvText(event.target.value)} placeholder="mis. 300" />
        </label>
      </div>
      <p className="stat-hint">
        {source ? `GMV: ${source}. ` : "GMV belum ada, jadi harga di bawah belum menghitung penjualan. "}
        {!viewsValue && "Tayangan belum diukur: cek statistiknya dulu atau ketik angkanya."}
      </p>
      {gmvText !== null && <button type="button" className="button-outline" onClick={save}>Simpan GMV</button>}
      {message && <p className="stat-hint" role="status">{message}</p>}
      <p className="stat-total"><strong>{rp(result.price)}</strong> <span>per video</span></p>
      <p className="stat-hint">
        {rp(BASE_FEE)} + {number.format(views)} × Rp{PER_VIEW} ({rp(result.reach)}) + {(GMV_SHARE * 100).toLocaleString("id-ID")}% GMV ({rp(result.sales)}) = {rp(result.total)}, dibulatkan ke bawah.
      </p>
      <p>2 video {rp(packages.two)} · 4 video {rp(packages.four)} · 2x revisi {rp(packages.revisions)}</p>
      <p className="stat-hint">Sudah termasuk keranjang kuning dan boost code 365 hari. Belum termasuk fee agensi.</p>
    </section>
  );
}
