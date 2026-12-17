import { APIFY_ENABLED, RISET_NICHE_ENABLED } from "@/lib/features";

export default function TutorialPage() {
  const steps = [
    ["Sumber data", "Produk TikTok Shop, penjualan, dan komisinya diambil dari dashboard MCN Picnic Club dan diperbarui oleh admin. Data Shopee adalah data terakhir sebelum 17 Desember 2026."],
    ...(RISET_NICHE_ENABLED ? [["Tentukan niche", "Tiap hari satu kata kunci berbeda diambil dari berbagai kategori. Niche yang kamu tambahkan di menu Riset (misalnya: tas selempang) ikut mendapat giliran, sekitar seminggu sekali."]] : []),
    ["Saring dengan filter pintar", "Pakai kategori, 🎯 Siap Affiliate, 💎 Pesaing Sepi, 📅 Musim Berikutnya, dan 🛡️ Sembunyikan Waspada."],
    ...(APIFY_ENABLED ? [["Cek tren minggu ini", "Menu Tren berisi hashtag yang sedang ramai dan video organik teratas di TikTok Indonesia, diperbarui tiap 6 hari. Pakai sebagai ide format, bukan untuk disalin."]] : []),
    ["Simpan kandidat", "Klik Simpan pada produk yang menarik. Semua yang disimpan muncul paling atas saat membuat konten."],
    ["Buat konten", "Di menu Konten pilih produk, karakter akun, dan format."],
    ["Atur jadwal", "Di menu Jadwal ubah status (Siap Produksi, Rekaman, Terjadwal, Tayang) dan isi tanggal. Setelah tayang, catat tayangan dan pesanannya."],
    ["Bagikan link produk", "Tombol Lihat produk dan Salin link produk untuk Shopee sudah memakai link affiliate Picnic Club."],
  ];
  const terms = [
    ["Baru Meledak", "Skor potensi 60 ke atas. Untuk TikTok Shop artinya penjualan 7 hari terakhir jauh lebih cepat daripada rata-rata sebulan."],
    ["Siap Affiliate", "Harga Rp30–150 rb dan rating minimal 4,7 (atau belum ada rating), dengan penjualan minimal 10 per bulan, atau 20 total bila angka bulanan belum ada."],
    ["Pesaing Sepi", "Paling banyak 3 penjual berbeda dengan judul produk yang mirip di katalog kita. Ini estimasi kasar, bukan seluruh marketplace."],
    ["Musim Berikutnya", "Judul atau kategori cocok dengan kampanye yang sedang berjalan atau mulai dalam 60 hari."],
    ["Waspada", "Angka yang tidak masuk akal, misalnya omzet besar tapi terjual 0, atau rating rendah dengan penjualan sangat besar."],
  ];
  return (
    <>
      <div className="th-head">
        <h1>Tutorial</h1>
        <p>Cara memakai Riset Produk, dari mencari produk sampai konten tayang.</p>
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
        <p className="th-muted">Terjual dan omzet selalu estimasi dari data scraper. Pakai sebagai petunjuk arah, bukan angka pasti.</p>
      </section>
    </>
  );
}
