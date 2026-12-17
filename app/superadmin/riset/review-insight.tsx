"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { APIFY_ENABLED } from "@/lib/features";
import { REVIEW_REFRESH_AFTER_DAYS, type ReviewRow } from "@/lib/riset-ulasan";
import { useResearch, type Product } from "./research-context";
import { timeAgo } from "./format";

const number = new Intl.NumberFormat("id-ID");

function Points({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h4>{title}</h4>
      <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
    </div>
  );
}

/** What other buyers say about the picked product. The content generator reads the same summary. */
export function ReviewInsight({ product }: { product: Product }) {
  const { setFlash } = useResearch();
  const [row, setRow] = useState<ReviewRow | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase || product.platform !== "tiktok") return;
    let alive = true;
    setRow(undefined);
    supabase
      .from("research_reviews")
      .select("product_id,reviews,summary,stats,fetched_at")
      .eq("product_id", product.id)
      .maybeSingle()
      .then(({ data }) => alive && setRow(data as ReviewRow | null));
    return () => {
      alive = false;
    };
  }, [product.id, product.platform]);

  if (product.platform !== "tiktok") return <p className="th-muted">Ulasan pembeli baru tersedia untuk produk TikTok Shop.</p>;

  async function load(refresh: boolean) {
    setBusy(true);
    try {
      const response = await fetch("/api/riset/ulasan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ product_id: product.id, refresh }) });
      const body = (await response.json().catch(() => null)) as (ReviewRow & { error?: string }) | null;
      if (!response.ok || !body?.reviews) throw new Error(body?.error ?? "Gagal mengambil ulasan. Coba lagi.");
      setRow(body);
      if (!body.summary) setFlash("Ulasan sudah tersimpan, tapi AI belum bisa merangkum. Klik sekali lagi, tanpa biaya tambahan.");
    } catch (error) {
      setFlash(error instanceof Error ? error.message : "Gagal mengambil ulasan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  // A reply for the previously picked product must not show under this one.
  const current = row && row.product_id === product.id ? row : null;
  if (row === undefined) return <p className="th-muted">Memuat ulasan...</p>;
  if (!current?.summary) {
    if (!APIFY_ENABLED) return <p className="th-muted">Belum ada ringkasan ulasan untuk produk ini.</p>;
    return (
      <div className="th-ulasan">
        <button type="button" className="th-btn-o" disabled={busy} onClick={() => load(false)}>{busy ? "Mengambil ulasan, sekitar 1 menit..." : "💬 Ambil ulasan pembeli"}</button>
        <p className="th-muted">Opsional. AI merangkum pujian dan keluhan pembeli lain, lalu memakainya sebagai bahan naskah.</p>
      </div>
    );
  }

  const { summary, stats, reviews } = current;
  const old = Date.now() - new Date(current.fetched_at).getTime() >= REVIEW_REFRESH_AFTER_DAYS * 86_400_000;
  return (
    <div className="th-ulasan">
      <p className="th-muted">
        {stats ? <>Rating {stats.average === null ? "–" : String(stats.average).replace(".", ",")} dari {number.format(stats.total)} ulasan{stats.low_percent === null ? "" : `, bintang 1–3 hanya ${String(stats.low_percent).replace(".", ",")}%`}. </> : null}
        Dirangkum dari {reviews.length} ulasan (sengaja memuat bintang rendah), diambil {timeAgo(current.fetched_at)}. Otomatis dipakai saat membuat konten.
      </p>
      <div className="th-ulasan-grid">
        <Points title="👍 Dipuji" items={summary.praise} />
        <Points title="👎 Dikeluhkan" items={summary.complaints} />
        <Points title="💡 Sampaikan ke penonton" items={summary.tips} />
      </div>
      <details>
        <summary>Lihat ulasan aslinya</summary>
        <ul className="th-ulasan-list">{reviews.map((review, i) => <li key={i}><b>{review.rating}★</b> {review.text}</li>)}</ul>
      </details>
      {APIFY_ENABLED && old && <button type="button" className="th-btn-o th-small" disabled={busy} onClick={() => load(true)}>{busy ? "Mengambil..." : "Ambil ulang"}</button>}
    </div>
  );
}
