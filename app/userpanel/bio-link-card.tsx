"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";

/** How long the button keeps saying "Tersalin" after a copy. */
const COPIED_MS = 2500;

/**
 * "Pasang di bio": the creator's public address with a one-tap copy button and the steps for
 * Instagram and TikTok. It warns first when the page is hidden or still empty, because a link
 * in a bio is only worth something once visitors find something behind it.
 */
export function BioLinkCard({ username, published, linkCount }: { username: string; published: boolean; linkCount: number }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const address = `picnicclub.id/@${username}`;

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/@${username}`);
      setCopied(true);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  return (
    <section className="bio-cta" aria-labelledby="bio-cta-title">
      <h2 id="bio-cta-title">Pasang di bio</h2>
      <p>Satu tautan untuk semua: produk affiliate, media sosial, dan kontak untuk brand.</p>

      {!published && (
        <p className="bio-cta-warn">
          Halaman kamu masih tersembunyi. Publikasikan dulu lewat tombol <strong>Bagikan &amp; publikasi</strong> di atas.
        </p>
      )}
      {published && linkCount === 0 && (
        <p className="bio-cta-warn">
          Halaman kamu belum punya tautan. Tambahkan dulu minimal 3 tautan di <strong>Minisite Kamu</strong>, baru pasang di bio.
        </p>
      )}

      <div className="bio-cta-row">
        <span className="bio-cta-address">{address}</span>
        <button type="button" className="button-dark" onClick={copy}>
          {copied ? <Check size={15} /> : <Copy size={15} />}
          {copied ? "Tersalin" : "Salin link"}
        </button>
      </div>
      <p className="bio-cta-status" role="status">
        {failed ? "Tidak bisa menyalin otomatis. Tekan lama alamat di atas, lalu pilih Salin." : copied ? "Sekarang tempel di bio kamu." : ""}
      </p>

      <details>
        <summary>Cara pasang di Instagram</summary>
        <ol>
          <li>Buka profil Instagram, lalu ketuk <strong>Edit profil</strong>.</li>
          <li>Ketuk <strong>Tautan</strong>, lalu <strong>Tambahkan tautan eksternal</strong>.</li>
          <li>Tempel alamatnya, lalu simpan.</li>
        </ol>
      </details>
      <details>
        <summary>Cara pasang di TikTok</summary>
        <ol>
          <li>Buka profil TikTok, lalu ketuk <strong>Edit profil</strong>.</li>
          <li>Pilih <strong>Website</strong> atau <strong>Tautan</strong>, tempel alamatnya, lalu simpan.</li>
        </ol>
        <p>
          Kalau pilihan itu belum muncul, biasanya karena followers belum sampai 1.000. Pasang dulu di Instagram atau
          status WhatsApp.
        </p>
      </details>
    </section>
  );
}
