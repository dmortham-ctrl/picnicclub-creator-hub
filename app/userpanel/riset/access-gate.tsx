"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { useResearch, type AccessAnswer } from "./research-context";

const MESSAGES: Partial<Record<AccessAnswer["result"], string>> = {
  "not-found": "Akun TikTok itu tidak bisa dibaca sistem. Cek penulisan username-nya (tanpa spasi). Kalau sudah benar, mungkin TikTok menyembunyikan akunmu dari sistem kami: tekan tombol Minta dicek admin di bawah supaya dicek manual.",
  "bad-handle": "Kolom ini untuk username TikTok kamu (contoh: @namakamu), bukan alamat minisite. Alamat minisite ditempel di profil TikTok, di kolom Tautan atau Bio.",
  unreachable: "Profil TikTok sedang tidak bisa dibaca. Tunggu sebentar, lalu coba lagi.",
  taken: "Akun TikTok itu sudah dipakai member lain.",
  "no-profile": "Kamu belum mengisi username minisite. Isi dulu, lalu kembali ke sini.",
  "handle-needed": "Tulis username TikTok kamu dulu.",
};

// Same WhatsApp number as the footer, contact page and support form.
const ADMIN_WA = "6282353677282";

/** The failed checks an admin can settle by looking at the TikTok profile, with how each one is described in the chat message. */
const ADMIN_CHECK: Partial<Record<AccessAnswer["result"], string>> = {
  "not-found": "akun TikTok tidak bisa dibaca sistem",
  unreachable: "profil TikTok sedang tidak bisa dibaca",
  "no-link": "alamat minisite tidak terbaca di profil TikTok",
  taken: "akun TikTok tercatat dipakai member lain",
};

/** WhatsApp chat to the admin with the details already filled in; the member only has to press send. */
function adminCheckLink(reason: string, username: string, tiktok: string) {
  const text = [
    "Halo admin Picnic, mohon dicek manual akses Riset Produk saya.",
    `Minisite: picnicclub.id/${username}`,
    `TikTok: @${tiktok}`,
    `Kendala: ${reason}`,
  ].join("\n");
  return `https://wa.me/${ADMIN_WA}?text=${encodeURIComponent(text)}`;
}

/** Shown instead of the panel until the member's TikTok bio carries their Picnic Club address. */
export function AccessGate() {
  const { accessHandle, accessLost, userId, verifyAccess } = useResearch();
  // The member's own address, so it can be copied straight into the TikTok bio.
  // undefined while it is being looked up, null when the member has not filled in a username yet.
  const [ownUsername, setOwnUsername] = useState<string | null | undefined>(undefined);
  const [ownCopied, setOwnCopied] = useState(false);
  const [handle, setHandle] = useState(accessHandle);
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<AccessAnswer | null>(null);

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
      await navigator.clipboard.writeText(`picnicclub.id/${ownUsername}`);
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

  const ownAddress = ownUsername ? `picnicclub.id/${ownUsername}` : null;
  const adminReason = answer ? ADMIN_CHECK[answer.result] : undefined;
  const checkedHandle = (answer?.handle ?? handle).trim().replace(/^@/, "");
  const message = answer && answer.result !== "ok" && answer.result !== "no-link" ? (MESSAGES[answer.result] ?? answer.error) : null;

  return (
    <section className="th-card th-gate">
      <h1>Riset Produk untuk member Picnic Club</h1>
      <p className="th-muted">
        Riset Produk bisa dibuka oleh member yang sudah memasang link minisite Picnic Club di profil TikTok-nya. Pasang linknya, lalu cek di bawah. Pengecekan otomatis, tidak perlu menunggu persetujuan.
      </p>

      {accessLost && !answer && (
        <p className="th-gate-note" role="status">Akses Riset kamu ditutup karena alamat minisite tidak lagi ada di profil TikTok kamu. Pasang lagi alamatnya, lalu cek di bawah untuk membukanya kembali.</p>
      )}

      {ownUsername === undefined && <p className="th-muted">Memuat alamat minisite kamu...</p>}

      {ownUsername === null && (
        <div className="th-gate-note" role="status">
          <p>Kamu belum mengisi username minisite. Isi username dulu di minisite kamu, karena username itu yang jadi alamat untuk dipasang di bio TikTok. Setelah itu kembali ke halaman ini.</p>
          <Link href="/admin" className="th-btn th-gate-copy">Isi username minisite</Link>
        </div>
      )}

      {ownAddress && (
        <>
          <div className="th-gate-copyfirst">
            <p>Salin alamat minisite kamu dulu:</p>
            <span className="th-gate-address">
              <code>{ownAddress}</code>
              <button type="button" className="th-btn" onClick={copyOwn}>{ownCopied ? "Tersalin" : "Salin"}</button>
            </span>
          </div>

          <ol className="th-gate-steps">
            <li>
              Buka TikTok, klik <strong>Edit profil</strong>, lalu tempel alamat yang sudah kamu salin ke kolom <strong>Tautan</strong>, atau bisa juga ke <strong>Bio</strong>.
            </li>
            <li>Simpan, lalu tulis username TikTok kamu di bawah dan tekan <strong>Cek profil TikTok</strong>.</li>
          </ol>

          <form className="th-gate-form" onSubmit={submit}>
            <input type="text" placeholder="Username TikTok, contoh: @namakamu" value={handle} onChange={(event) => setHandle(event.target.value)} aria-label="Username TikTok" autoCapitalize="none" autoCorrect="off" />
            <button type="submit" className="th-btn" disabled={busy || !handle.trim()}>{busy ? "Mengecek..." : "Cek profil TikTok"}</button>
          </form>

          {answer?.result === "no-link" && (
            <div className="th-gate-note" role="status">
              <p>
                Alamat minisitemu belum ada di profil <strong>@{answer.handle}</strong>. Pastikan tertulis persis <code>{ownAddress}</code> di kolom Tautan atau Bio, lalu cek lagi.
              </p>
              <p className="th-muted">{answer.link ? `Kolom Tautan yang terbaca: “${answer.link}”` : "Kolom Tautan terbaca kosong."}</p>
              {answer.bio ? <p className="th-muted">Bio yang terbaca: “{answer.bio}”</p> : null}
            </div>
          )}
          {message && <p className="th-gate-note" role="status">{message}</p>}
          {adminReason && (
            <a className="th-btn th-gate-wa" href={adminCheckLink(adminReason, ownUsername as string, checkedHandle)} target="_blank" rel="noreferrer">
              Minta dicek admin lewat WhatsApp
            </a>
          )}
        </>
      )}
    </section>
  );
}
