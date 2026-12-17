"use client";

import { APIFY_ENABLED, RISET_NICHE_ENABLED } from "@/lib/features";
import { useResearch } from "../research-context";

export default function TutorialPage() {
  const { isAdmin } = useResearch();
  const steps = [
    ["Sumber data", "Produk TikTok Shop dan Shopee, penjualan, dan komisinya diambil dari dashboard MCN Picnic Club dan diperbarui oleh admin."],
    ...(RISET_NICHE_ENABLED ? [["Tentukan niche", "Tiap hari satu kata kunci berbeda diambil dari berbagai kategori. Niche yang kamu tambahkan di menu Riset (misalnya: tas selempang) ikut mendapat giliran, sekitar seminggu sekali."]] : []),
    ["Pilih marketplace, daftar, dan kategori", "Di menu Riset pilih TikTok Shop atau Shopee, lalu daftarnya (TikTok: Bestsellers, Top-rated, Trending; Shopee: Trending, Terlaris) dan kategorinya. Urutannya sama dengan dashboard MCN, dan bisa diurutkan ulang menurut komisi."],
    ...(APIFY_ENABLED ? [["Cek tren minggu ini", "Menu Tren berisi hashtag yang sedang ramai dan video organik teratas di TikTok Indonesia, diperbarui tiap 6 hari. Pakai sebagai ide format, bukan untuk disalin."]] : []),
    ["Simpan kandidat", "Klik Simpan pada produk yang menarik, lalu lihat lagi lewat centang Tersimpan di menu Riset."],
    ...(isAdmin
      ? [
          ["Buat konten", "Di menu Konten pilih produk, karakter akun, dan format."],
          ["Atur jadwal", "Di menu Jadwal ubah status (Siap Produksi, Rekaman, Terjadwal, Tayang) dan isi tanggal. Setelah tayang, catat tayangan dan pesanannya."],
        ]
      : []),
    ["Tambahkan ke etalase kamu", "Cari produk yang sama di aplikasi TikTok atau Shopee dari akunmu sendiri, tambahkan ke etalase, lalu pasang di videomu supaya komisinya masuk ke akunmu."],
    ["Tombol produk di panel", "Lihat produk (Shopee) memakai link affiliate Picnic Club, jadi jangan disebarkan sebagai linkmu. Cari produk (TikTok) membuka pencarian Tokopedia."],
  ];
  const terms = [
    ["Bestsellers", "Produk terlaris menurut penjualan sebulan."],
    ["Top-rated", "Produk dengan persentase ulasan positif tertinggi."],
    ["Trending", "TikTok Shop: penjualan 7 hari terakhir. Shopee: produk dengan kenaikan penjualan terbesar dalam 7 hari."],
    ["Terlaris", "Shopee: jumlah barang terjual dalam 30 hari terakhir."],
    ["Komisi affiliate", "Persentase yang dibayar penjual untuk setiap penjualan. Komisi per penjualan adalah nilainya dalam rupiah dari harga yang tertera."],
    ["Komisi hingga", "Shopee hanya menyebut batas tertinggi komisi, jadi komisi yang diterima bisa lebih kecil."],
  ];
  return (
    <>
      <div className="th-head">
        <h1>Tutorial</h1>
        <p>Cara memakai Riset Produk, dari mencari produk sampai dipasang di video.</p>
      </div>
      <section className="th-card">
        <h3>Langkah singkat</h3>
        <ol className="th-steps">
          {steps.map(([title, text]) => <li key={title}><strong>{title}</strong><span>{text}</span></li>)}
        </ol>
      </section>
      <section className="th-card">
        <h3>Arti label dan filter</h3>
        <dl className="th-terms">
          {terms.map(([term, text]) => <div key={term}><dt>{term}</dt><dd>{text}</dd></div>)}
        </dl>
        <p className="th-muted">Angka berasal dari dashboard MCN saat terakhir diperbarui. Harga, komisi, dan stok bisa berubah, jadi cek lagi sebelum membuat konten.</p>
      </section>
    </>
  );
}
