"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { WINDOW_DAYS, parseAccountInput, type AccountCheck, type StatPlatform } from "@/lib/creator-stats";

const number = new Intl.NumberFormat("id-ID");
const show = (value: number | null) => (value === null ? "–" : number.format(value));
const showPercent = (value: number | null) => (value === null ? "–" : `${number.format(value)}%`);
const PLATFORM = { tiktok: "TikTok", instagram: "Instagram" } as const;
const profileUrl = (platform: StatPlatform, handle: string) => (platform === "tiktok" ? `https://www.tiktok.com/@${handle}` : `https://www.instagram.com/${handle}/`);

/** Look up any TikTok or Instagram account, registered or not. Results are kept so they can be compared. */
export function AccountChecker({ initial, onSales }: { initial: string; onSales: (handle: string) => void }) {
  const [text, setText] = useState(initial);
  const [platform, setPlatform] = useState<StatPlatform>("tiktok");
  const [rows, setRows] = useState<AccountCheck[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    if (!supabase) return setRows([]);
    const { data, error } = await supabase.from("account_checks").select("platform,handle,followers,median_views,engagement_percent,posts_counted,note,fetched_at,window_days").order("fetched_at", { ascending: false }).limit(500);
    if (error) setMessage("Gagal memuat daftar.");
    setRows((data ?? []) as AccountCheck[]);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function check(event: FormEvent) {
    event.preventDefault();
    const account = parseAccountInput(text, platform);
    if (!account) return setMessage("Isi username (tanpa spasi) atau link profil TikTok/Instagram.");
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/creator-stats", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ account }) });
      const body = (await response.json().catch(() => null)) as { check?: AccountCheck; cached?: boolean; error?: string } | null;
      if (!response.ok || !body?.check) throw new Error(body?.error ?? `Gagal (${response.status}).`);
      const result = body.check;
      const name = `@${result.handle} di ${PLATFORM[result.platform]}`;
      if (result.followers === null) setMessage(`${name}: ${result.note ?? "tidak terbaca"}.`);
      else {
        setText("");
        setMessage(body.cached ? `${name} sudah dicek dalam 7 hari ini, ada di daftar.` : `${name} selesai dicek.`);
        await load();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Gagal mengambil data.");
    }
    setBusy(false);
  }

  async function remove(row: AccountCheck) {
    if (!supabase) return;
    const { error } = await supabase.from("account_checks").delete().eq("platform", row.platform).eq("handle", row.handle);
    if (error) return setMessage("Gagal menghapus.");
    await load();
  }

  return (
    <>
      <form className="stat-check" onSubmit={check}>
        <input value={text} onChange={(event) => setText(event.target.value)} placeholder="Username atau link profil..." aria-label="Username atau link profil" maxLength={300} />
        <select value={platform} onChange={(event) => setPlatform(event.target.value as StatPlatform)} aria-label="Platform">
          <option value="tiktok">TikTok</option>
          <option value="instagram">Instagram</option>
        </select>
        <button type="submit" className="button-dark" disabled={busy || !text.trim()}>{busy ? "Mengecek... (1–3 menit)" : "Cek statistik"}</button>
      </form>
      {message && <p className="cms-message" role="status">{message}</p>}
      <div className="stat-wrap">
        <table className="stat-table stat-checks">
          <thead>
            <tr><th>Akun</th><th>Platform</th><th className="n">Followers</th><th className="n">Video dihitung</th><th className="n">Tayangan tengah</th><th className="n">Interaksi</th><th>Dicek</th><th></th></tr>
          </thead>
          <tbody>
            {(rows ?? []).map((row) => (
              <tr key={`${row.platform}:${row.handle}`}>
                <td><a href={profileUrl(row.platform, row.handle)} target="_blank" rel="noopener noreferrer"><strong>@{row.handle}</strong></a>{row.platform === "tiktok" && <button type="button" className="stat-remove stat-sales-link" onClick={() => onSales(row.handle)}>Harga & penjualan</button>}{row.window_days !== WINDOW_DAYS ? <small>Angka lama, cek ulang</small> : row.note && <small>{row.note}</small>}</td>
                <td>{PLATFORM[row.platform]}</td>
                <td className="n">{show(row.followers)}</td>
                <td className="n">{show(row.posts_counted)}</td>
                <td className="n">{show(row.median_views)}</td>
                <td className="n">{showPercent(row.engagement_percent)}</td>
                <td>{new Date(row.fetched_at).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}</td>
                <td className="n"><button type="button" className="stat-remove" onClick={() => remove(row)}>Hapus</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows !== null && rows.length === 0 && <p className="hero-copy">Belum ada akun yang dicek.</p>}
    </>
  );
}
