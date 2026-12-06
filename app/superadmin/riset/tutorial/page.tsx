export default function TutorialPage() {
  const steps = [
    ["Ambil data", "Jalankan scraper Apify (TikTok Shop Top Products atau Shopee Scraper), lalu unduh hasilnya sebagai JSON dari tab Output."],
    ["Impor ke panel", "Di Dashboard klik Impor data Apify, pilih file JSON, isi kurs dolar, lalu Impor. Produk yang sama diperbarui, bukan digandakan."],
    ["Saring dengan filter pintar", "Di menu Riset pakai 🚀 Baru Meledak, 🎯 Siap Affiliate, 💎 Pesaing Sepi, 📅 Musim Berikutnya, dan 🛡️ Sembunyikan Waspada."],
    ["Simpan kandidat", "Klik Simpan pada produk yang menarik. Semua yang disimpan bisa disaring lewat kotak Tersimpan."],
    ["Unduh bila perlu", "Tombol Unduh Excel (CSV) mengekspor hasil saringan yang sedang tampil."],
  ];
  const terms = [
    ["Baru Meledak", "Skor potensi 60 ke atas. Skor dihitung dari pertumbuhan penjualan, umur produk, dan volume."],
    ["Siap Affiliate", "Harga Rp30–150 rb, rating minimal 4,7 (atau belum ada rating), terjual minimal 10 per bulan."],
    ["Pesaing Sepi", "Paling banyak 3 penjual berbeda dengan judul produk yang mirip di katalog kita. Ini estimasi kasar, bukan seluruh marketplace."],
    ["Musim Berikutnya", "Judul atau kategori cocok dengan kampanye yang sedang berjalan atau mulai dalam 60 hari."],
    ["Waspada", "Angka yang tidak masuk akal, misalnya omzet besar tapi terjual 0, atau rating rendah dengan penjualan sangat besar."],
  ];
  return (
    <>
      <div className="th-head">
        <h1>Tutorial</h1>
        <p>Cara memakai Riset Produk dari awal sampai ketemu produk yang layak dipromosikan.</p>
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
        <p className="th-muted">Terjual per bulan dan omzet selalu estimasi dari data scraper. Pakai sebagai petunjuk arah, bukan angka pasti.</p>
      </section>
    </>
  );
}
