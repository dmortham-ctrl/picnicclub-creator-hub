"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { RUPIAH_PER_USD, SALES_COLUMNS, SALES_COST_LABEL, SALES_REFRESH_DAYS, type AccountSales } from "@/lib/creator-sales";
import { PriceCard } from "./price-card";

const number = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 });
const usd = (value: number) => `US$${number.format(value)}`;
const rupiah = (value: number) => `Rp${compact.format(value * RUPIAH_PER_USD)}`;
const date = (value: string) => new Date(value).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

/** Shows the saved sales figures of one TikTok account; looking them up costs money, so it takes a click. */
export function SalesDialog({ handle, onClose }: { handle: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [sales, setSales] = useState<AccountSales | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    let current = true;
    (async () => {
      const { data, error } = (await supabase?.from("account_sales").select(SALES_COLUMNS).eq("handle", handle).maybeSingle()) ?? { data: null, error: null };
      if (!current) return;
      if (error) setMessage("Gagal memuat data tersimpan.");
      setSales((data as AccountSales | null) ?? null);
    })();
    return () => {
      current = false;
    };
  }, [handle]);

  async function check() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/creator-sales", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ handle }) });
      const body = (await response.json().catch(() => null)) as { sales?: AccountSales; error?: string } | null;
      if (!response.ok || !body?.sales) throw new Error(body?.error ?? `Gagal (${response.status}).`);
      setSales(body.sales);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Gagal mengambil data.");
    }
    setBusy(false);
  }

  const stale = !!sales && Date.now() - new Date(sales.fetched_at).getTime() >= SALES_REFRESH_DAYS * 86_400_000;
  const revenue = sales?.revenue_usd ?? 0;

  return (
    <dialog ref={dialog} className="stat-dialog" onClose={onClose} aria-labelledby="sales-title">
      <div className="stat-dialog-head">
        <h3 id="sales-title">Harga & penjualan @{handle}</h3>
        <button type="button" className="stat-remove" onClick={() => dialog.current?.close()}>Tutup</button>
      </div>

      <PriceCard handle={handle} estimateJuta={sales && sales.videos_counted > 0 ? (revenue * RUPIAH_PER_USD) / 1_000_000 : null} />
      <h4>Penjualan lewat video</h4>
      {sales === undefined && <p>Memuat...</p>}
      {sales === null && <p>Belum pernah dicek. Yang diambil: video TikTok Shop dengan penjualan tertinggi dalam 30 hari terakhir.</p>}
      {sales && sales.videos_counted === 0 && (
        <p>
          <strong>Sumber data tidak mencatat penjualan lewat video untuk akun ini.</strong> Ini bukan bukti akunnya tidak menjual: penjualan lewat LIVE atau etalase tidak terhitung, dan sebagian akun tidak terpantau. Pastikan lewat dasbor affiliate kreator.
        </p>
      )}
      {sales && sales.videos_counted > 0 && (
        <>
          <p className="stat-total"><strong>{usd(revenue)}</strong> <span>± {rupiah(revenue)}</span></p>
          <p>Perkiraan omzet dari {sales.videos_counted} video terlaris dalam 30 hari, dengan {compact.format(sales.views ?? 0)} tayangan.</p>
          <p>
            {sales.ad_videos} dari {sales.videos_counted} video dipakai iklan. Omzet yang datang dari iklan setidaknya{" "}
            <strong>{revenue > 0 ? Math.round(((sales.ad_revenue_usd ?? 0) / revenue) * 100) : 0}%</strong>.
          </p>
          <h4>Video terlaris</h4>
          <ol>
            {sales.top_videos.map((video, index) => (
              <li key={video.url || index}>
                {video.url ? <a href={video.url} target="_blank" rel="noopener noreferrer">{video.title || "Video tanpa judul"}</a> : video.title || "Video tanpa judul"}
                <small>{usd(video.revenue_usd)} · {compact.format(video.views)} tayangan{video.is_ad ? " · iklan" : ""}{video.published_at ? ` · unggah ${date(video.published_at)}` : ""}</small>
              </li>
            ))}
          </ol>
        </>
      )}

      {message && <p className="cms-message" role="alert">{message}</p>}
      {(sales === null || stale || busy) && (
        <button type="button" className="button-dark" disabled={busy} onClick={check}>
          {busy ? "Mengecek... (± 1 menit)" : `${sales ? "Cek ulang" : "Cek sekarang"} (${SALES_COST_LABEL})`}
        </button>
      )}
      <small className="stat-foot">
        {sales ? `Dicek ${date(sales.fetched_at)}. ` : ""}Angka omzet adalah perkiraan penyedia data, bukan angka resmi TikTok. Rupiah memakai kurs perkiraan Rp{number.format(RUPIAH_PER_USD)}.
      </small>
    </dialog>
  );
}
