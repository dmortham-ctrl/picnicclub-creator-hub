"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { parseTikTokHandle } from "@/lib/riset-access";

type Row = { user_id: string; tiktok_handle: string; valid_until: string; manual: boolean; usernames: string[] };

const dateFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" });

/** Members who have Riset Produk, and a form to open it by hand for an account the automatic check cannot read. */
export function RisetAccessPanel() {
  const [rows, setRows] = useState<Row[]>([]);
  const [minisite, setMinisite] = useState("");
  const [handle, setHandle] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.from("research_access").select("user_id,tiktok_handle,valid_until,manual").order("manual", { ascending: false }).order("verified_at", { ascending: false });
    const list = (data ?? []) as Omit<Row, "usernames">[];
    const ids = list.map((row) => row.user_id);
    const { data: profiles } = ids.length ? await supabase.from("profiles").select("owner_id,username").in("owner_id", ids) : { data: [] };
    const names = new Map<string, string[]>();
    for (const p of (profiles ?? []) as { owner_id: string; username: string }[]) names.set(p.owner_id, [...(names.get(p.owner_id) ?? []), p.username]);
    setRows(list.map((row) => ({ ...row, usernames: names.get(row.user_id) ?? [] })));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function grant(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    const username = minisite.trim().replace(/^@/, "").toLowerCase();
    const tiktok = parseTikTokHandle(handle);
    if (!username || !tiktok) return setMessage("Isi username minisite dan username TikTok member.");
    setBusy(true);
    setMessage("");
    const { data: profile } = await supabase.from("profiles").select("owner_id").eq("username", username).maybeSingle();
    if (!profile?.owner_id) {
      setBusy(false);
      return setMessage(`Minisite "${username}" tidak ditemukan.`);
    }
    const { data, error } = await supabase.rpc("research_admin_grant", { p_user_id: profile.owner_id, p_handle: tiktok });
    setBusy(false);
    if (error) return setMessage(`Gagal: ${error.message}`);
    if (data === "taken") return setMessage(`Username TikTok ${tiktok} sudah dipakai member lain.`);
    setMessage(`Akses Riset dibuka untuk ${username} (TikTok ${tiktok}).`);
    setMinisite("");
    setHandle("");
    load();
  }

  async function revoke(row: Row) {
    if (!supabase || !window.confirm(`Cabut akses Riset untuk ${row.usernames[0] ?? row.tiktok_handle}?`)) return;
    const { error } = await supabase.rpc("research_admin_revoke", { p_user_id: row.user_id });
    setMessage(error ? `Gagal: ${error.message}` : "Akses dicabut.");
    load();
  }

  const active = rows.filter((row) => new Date(row.valid_until).getTime() > Date.now());

  return (
    <section className="admin-card">
      <div className="eyebrow">Akses Riset</div>
      <h2>Member dengan akses Riset Produk.</h2>
      <p className="hero-copy">Akses terbuka otomatis saat alamat minisite ada di profil TikTok. Untuk akun yang tidak bisa dibaca sistem, buka akses manual di bawah setelah kamu melihat sendiri bio-nya.</p>

      <form className="cms-toolbar" onSubmit={grant}>
        <input value={minisite} onChange={(event) => setMinisite(event.target.value)} placeholder="Username minisite, contoh: aisyacollecion" aria-label="Username minisite" autoCapitalize="none" />
        <input value={handle} onChange={(event) => setHandle(event.target.value)} placeholder="Username TikTok, contoh: aisyacollecion" aria-label="Username TikTok" autoCapitalize="none" />
        <button className="button-dark" type="submit" disabled={busy}>{busy ? "Menyimpan..." : "Buka akses manual"}</button>
      </form>
      {message && <p className="hero-copy" role="status">{message}</p>}

      <p className="hero-copy">{active.length} member punya akses saat ini.</p>
      <div className="cms-table">
        {active.map((row) => (
          <div className="cms-row" style={{ cursor: "default" }} key={row.user_id}>
            <div>
              <strong>{row.usernames[0] ?? "(tanpa minisite)"}</strong>
              <span> · TikTok {row.tiktok_handle} · {row.manual ? "manual, tanpa batas" : `otomatis, sampai ${dateFormat.format(new Date(row.valid_until))}`}</span>
            </div>
            <button type="button" className="button-outline" onClick={() => revoke(row)}>Cabut</button>
          </div>
        ))}
      </div>
    </section>
  );
}
