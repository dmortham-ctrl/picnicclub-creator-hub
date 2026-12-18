"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { useResearch, type AccessAnswer } from "./research-context";

const MESSAGES: Partial<Record<AccessAnswer["result"], string>> = {
  "not-found": "Akun TikTok itu tidak ditemukan. Cek penulisan username-nya (tanpa spasi).",
  unreachable: "TikTok sedang tidak bisa dibaca. Tunggu sebentar, lalu coba lagi.",
  taken: "Akun TikTok itu sudah dipakai member lain.",
  "no-profile": "Kamu belum punya halaman Picnic Club. Buat dulu di akun kamu, lalu kembali ke sini.",
  "handle-needed": "Tulis username TikTok kamu dulu.",
};

/** Shown instead of the panel until the member's TikTok bio carries their Picnic Club address. */
export function AccessGate() {
  const { accessHandle, userId, verifyAccess } = useResearch();
  // The member's own address, so it can be copied straight into the TikTok bio.
  const [ownUsername, setOwnUsername] = useState<string | null>(null);
  const [ownCopied, setOwnCopied] = useState(false);
  const [handle, setHandle] = useState(accessHandle);
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<AccessAnswer | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!supabase || !userId) return;
    supabase
      .from("profiles")
      .select("username")
      .eq("owner_id", userId)
      .order("created_at")
      .limit(1)
      .then(({ data }) => setOwnUsername((data?.[0]?.username as string | undefined) ?? null));
  }, [userId]);

  async function copyOwn() {
    if (!ownUsername) return;
    try {
      await navigator.clipboard.writeText(`picnicclub.id/@${ownUsername}`);
      setOwnCopied(true);
      setTimeout(() => setOwnCopied(false), 2500);
    } catch {
      /* the address stays on screen to copy by hand */
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setAnswer(await verifyAccess(handle));
    setBusy(false);
  }

  async function copy(address: string) {
    try {
      await navigator.clipboard.writeText(`https://${address}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* the address stays on screen to copy by hand */
    }
  }

  const address = answer?.address;
  const message = answer && answer.result !== "ok" && answer.result !== "no-link" ? (MESSAGES[answer.result] ?? answer.error) : null;

  return (
    <section className="th-card th-gate">
      <h1>Riset Produk untuk member Picnic Club</h1>
      <p className="th-muted">
        Riset Produk bisa dibuka oleh member yang sudah memasang link Picnic Club di bio TikTok-nya. Pasang linknya, lalu cek di bawah. Pengecekan otomatis, tidak perlu menunggu persetujuan.
      </p>

      <ol className="th-gate-steps">
        <li>Buka TikTok, ketuk <strong>Edit profil</strong>, lalu isi <strong>Bio</strong> dengan alamat halamanmu, contoh: <code>picnicclub.id/@{ownUsername ?? "usernamekamu"}</code>. Tulis di kolom Bio (teks), bukan hanya di kolom Website.
          {ownUsername && (
            <button type="button" className="th-btn th-gate-copy" onClick={copyOwn}>
              {ownCopied ? "Tersalin, tempel di bio TikTok" : "Salin username"}
            </button>
          )}
        </li>
        <li>Simpan, lalu tulis username TikTok kamu di bawah dan tekan <strong>Cek bio TikTok</strong>.</li>
      </ol>

      <form className="th-gate-form" onSubmit={submit}>
        <input type="text" placeholder="Username TikTok, contoh: @namakamu" value={handle} onChange={(event) => setHandle(event.target.value)} aria-label="Username TikTok" autoCapitalize="none" autoCorrect="off" />
        <button type="submit" className="th-btn" disabled={busy || !handle.trim()}>{busy ? "Mengecek..." : "Cek bio TikTok"}</button>
      </form>

      {answer?.result === "no-link" && (
        <div className="th-gate-note" role="status">
          <p>
            Alamat halamanmu belum ada di bio <strong>@{answer.handle}</strong>. Pastikan tertulis persis{" "}
            {address ? <code>{address}</code> : "alamat halamanmu"} di kolom Bio, lalu cek lagi.
          </p>
          {answer.bio ? <p className="th-muted">Bio yang terbaca: “{answer.bio}”</p> : <p className="th-muted">Bio kamu terbaca kosong.</p>}
          {address && <button type="button" className="th-ghost" onClick={() => copy(address)}>{copied ? "Tersalin" : "Salin alamat"}</button>}
        </div>
      )}
      {message && <p className="th-gate-note" role="status">{message} {answer?.result === "no-profile" && <Link href="/userpanel">Ke akun saya</Link>}</p>}
    </section>
  );
}
