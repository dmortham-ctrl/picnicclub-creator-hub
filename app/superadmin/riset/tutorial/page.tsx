export default function TutorialPage() {
  const steps = [
    ["Data masuk otomatis", "Tiap hari pukul 03.00 WIB produk Shopee dan TikTok Shop diambil sendiri. Tidak ada yang perlu diimpor."],
    ["Tentukan niche", "Tiap hari satu kata kunci berbeda diambil dari berbagai kategori. Niche yang kamu tambahkan di menu Riset (misalnya: tas selempang) ikut mendapat giliran, sekitar seminggu sekali."],
    ["Saring dengan filter pintar", "Pakai kategori, 🎯 Siap Affiliate, 💎 Pesaing Sepi, 📅 Musim Berikutnya, dan 🛡️ Sembunyikan Waspada."],
    ["Cek tren minggu ini", "Menu Tren berisi hashtag yang sedang ramai dan video organik teratas di TikTok Indonesia, diperbarui tiap 6 hari. Pakai sebagai ide format, bukan untuk disalin."],
    ["Simpan kandidat", "Klik Simpan pada produk yang menarik. Semua yang disimpan muncul paling atas saat membuat konten."],
    ["Buat konten", "Di menu Konten pilih produk, karakter akun, dan format. Untuk produk TikTok Shop, klik Ambil ulasan pembeli lebih dulu supaya naskahnya berangkat dari pengalaman pembeli asli. AI menyusun hook, storyboard, caption, hashtag, dan prompt video."],
    ["Atur jadwal", "Di menu Jadwal ubah status (Siap Produksi, Rekaman, Terjadwal, Tayang) dan isi tanggal. Setelah tayang, catat tayangan dan pesanannya."],
    ["Bagikan link produk", "Tombol Lihat produk dan Salin link produk untuk Shopee sudah memakai link affiliate Picnic Club."],
  ];
  const terms = [
    ["Baru Meledak", "Skor potensi 60 ke atas, dihitung dari pertumbuhan penjualan, umur produk, dan volume. Saat ini masih kosong: sumber data kita memberi total sejak produk dijual, bukan penjualan per bulan. Angka bulanan baru muncul setelah produk yang sama diambil lagi di hari lain."],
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
