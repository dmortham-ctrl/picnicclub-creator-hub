"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Status = { missing: string[]; connection: { account_name: string | null; refresh_expires_at: string } | null };

const OUTCOMES: Record<string, string> = {
  tersambung: "Akun kreator berhasil disambungkan.",
  ditolak: "Izin tidak diberikan di halaman TikTok.",
  kedaluwarsa: "Sesi sambungan kedaluwarsa. Tekan Hubungkan kreator sekali lagi.",
  "bukan-kreator": "Akun yang dipakai bukan akun kreator.",
  "izin-kurang": "Akun tersambung tanpa izin mencari produk, jadi tidak disimpan. Cek izin aplikasi di Partner Center.",
  "belum-diatur": "Kunci aplikasi kreator belum diisi di Vercel.",
  gagal: "Gagal menyambungkan akun kreator. Coba lagi.",
};

export function CreatorConnection() {
  const [status, setStatus] = useState<Status | null>(null);
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    const response = await fetch("/api/superadmin/tiktok-creator");
    const body = await response.json().catch(() => null);
    if (!response.ok) return setMessage(body?.error ?? `HTTP ${response.status}`);
    setStatus(body as Status);
  }, []);

  useEffect(() => {
    const outcome = new URLSearchParams(window.location.search).get("kreator");
    if (outcome) setMessage(OUTCOMES[outcome] ?? "");
    refresh().catch(() => setMessage("Gagal memeriksa sambungan kreator."));
  }, [refresh]);

  async function disconnect() {
    if (!window.confirm("Putuskan sambungan kreator? Untuk menyambung lagi harus memberi izin ulang.")) return;
    const response = await fetch("/api/superadmin/tiktok-creator", { method: "DELETE" });
    if (!response.ok) return setMessage("Gagal memutus sambungan.");
    setMessage("Sambungan kreator diputus.");
    await refresh();
  }

  const connection = status?.connection;
  const ready = status !== null && status.missing.length === 0;

  return (
    <section className="admin-card">
      <div className="eyebrow">Uji coba / Affiliate Creator API</div>
      <h2>Akun kreator.</h2>
      <p className="hero-copy">Dipakai untuk mencari produk di Product Marketplace affiliate. Masuk dengan akun TikTok <strong>kreator</strong>, bukan akun penjual.</p>
      {message && <p className="cms-message" role="status">{message}</p>}
      {status && (
        <>
          <div className="bulk-toolbar">
            <span>{connection ? `Tersambung${connection.account_name ? ` ke ${connection.account_name}` : ""}, izin berlaku sampai ${new Date(connection.refresh_expires_at).toLocaleDateString("id-ID", { dateStyle: "medium" })}` : "Belum ada kreator yang tersambung."}</span>
            <div>
              {connection && <button type="button" className="button-outline" onClick={disconnect}>Putuskan</button>}
              {/* A plain link: this is an API route that redirects to TikTok, so it must not be prefetched. */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              {ready && <a className="button-dark" href="/api/superadmin/tiktok-creator/connect">{connection ? "Sambungkan ulang" : "Hubungkan kreator"}</a>}
            </div>
          </div>
          {!ready && <p className="hero-copy">Isi {status.missing.join(" dan ")} di Vercel, lalu Redeploy.</p>}
          {ready && connection && <p className="hero-copy"><Link href="/superadmin/tiktok-produk">Buka halaman tes produk →</Link></p>}
        </>
      )}
    </section>
  );
}
