# PRD — Riset Produk Picnic Club

Status: **Draft v1 (belum ada kode yang dibuat)**
Pemilik: Picnic Club · Tanggal: 6 Desember 2026

---

## 1. Ringkasan

Fitur **Riset Produk** di picnicclub.id: anggota Picnic Club bisa melihat produk Shopee dan TikTok Shop yang sedang naik, menyaringnya dengan filter (Baru Meledak, Siap Affiliate, Pesaing Sepi, Musim Berikutnya, Waspada), menyimpannya ke watchlist, lalu meminta analisis AI. Fiturnya terinspirasi dari TrendHunter (trendhunter.cloud), tetapi dibangun di atas stack Picnic Club yang sudah ada (Next.js, Supabase, Vercel).

Data produk diambil **sekali** oleh sistem lewat Apify, disimpan di Supabase, lalu dibaca oleh semua anggota. Jumlah anggota tidak menambah biaya scraping.

## 2. Latar belakang dan tujuan

**Masalah.** Kreator Picnic Club memilih produk affiliate berdasarkan perasaan. Alat riset yang ada (TrendHunter) berbayar dan terpisah dari komunitas.

**Tujuan.**
1. Kreator Picnic Club bisa menemukan produk affiliate yang layak dipromosikan dalam kurang dari 5 menit.
2. Riset produk menjadi alasan tambahan untuk bergabung dan aktif di Picnic Club.
3. Biaya operasional terkendali dan bisa dipertanggungjawabkan per anggota aktif.

**Bukan tujuan (v1).** Menjadi tiruan 1:1 TrendHunter, ekstensi Chrome, integrasi Google Flow, aplikasi mobile.

## 3. Pengguna dan akses

| Peran | Kebutuhan |
|---|---|
| Anggota (kreator) | Mencari produk, memakai filter, watchlist, analisis link, AI |
| Admin Picnic Club | Memantau kualitas data, status scraping, biaya, dan token anggota |

Akses memakai login dan level anggota yang sudah ada. **Keputusan terbuka:** semua anggota, level tertentu, atau berbayar token (lihat bagian 14).

## 4. Ruang lingkup bertahap

| Fase | Isi | Hasil yang bisa dinilai |
|---|---|---|
| **0. Uji coba data** | Akun Apify, uji beberapa scraper, ambil ±300 produk per platform | Pilihan scraper dan biaya nyata per 1.000 produk |
| **1. MVP Riset** | Pipeline data, halaman Produk Winning, filter platform dan 5 chip, kalender musim, watchlist | Anggota bisa menyaring dan menyimpan produk |
| **2. Insight** | Grafik tren dari riwayat harian, halaman Rekomendasi, analisis link produk dengan AI | Anggota mendapat alasan di balik tiap produk |
| **3. AI Agency dan token** | Departemen AI, persona, riwayat proses, saldo token, pembayaran | AI berjalan tanpa merugikan biaya |
| **4. Opsional** | Ekstensi Chrome | Hanya kalau diminta |

## 5. Fitur dan kriteria penerimaan

### 5.1 Produk Winning (Fase 1)
- Tabel produk dengan kolom: gambar, judul, platform, harga, terjual, terjual per bulan (estimasi), omzet (estimasi), rating, ulasan, lencana tren, tombol watchlist.
- Tombol platform: **Semua / Shopee / TikTok Shop**.
- Lima chip filter yang bisa digabung (logika DAN): **Baru Meledak, Siap Affiliate, Pesaing Sepi, Musim Berikutnya, Waspada** (Waspada menyembunyikan produk berisiko).
- Urut berdasarkan omzet, terjual, skor, dan produk terbaru. Pencarian judul. Penomoran halaman.
- Setiap angka estimasi diberi label "estimasi".
- **Penerimaan:** hasil filter muncul di bawah 1 detik untuk katalog 5.000 produk. Jumlah hasil tampil di tiap chip. Mobile tetap bisa dipakai.

### 5.2 Kalender musim (Fase 1)
- Daftar kampanye (Mega Sale 9.9–12.12, Natal & Tahun Baru, Musim Hujan, Ramadan/Lebaran, Back to School) dengan tanggal mulai, puncak, dan hitung mundur.
- Dikelola admin di database, bukan di kode.

### 5.3 Watchlist (Fase 1)
- Anggota menyimpan produk dan menulis catatan. Hanya pemilik yang bisa melihat.

### 5.4 Grafik tren dan Rekomendasi (Fase 2)
- Grafik harga, terjual, dan ulasan per produk dari snapshot harian.
- Halaman Rekomendasi: daftar kurasi berdasarkan skor dan musim.

### 5.5 Analisis link produk (Fase 2)
- Anggota menempel link Shopee/TikTok Shop, sistem mengambil satu produk dan menampilkan analisis.
- Hasil disimpan per link. Link yang sama dalam 24 jam tidak di-scrape ulang.
- Batas pemakaian per anggota per hari.

### 5.6 AI Agency dan token (Fase 3)
- Departemen AI (analisis produk, ide konten, naskah, jadwal) dengan biaya token per proses.
- Saldo token per anggota, riwayat pemakaian, batas harian. Biaya per proses ditentukan setelah harga Claude API dicek.

## 6. Aturan filter dan skor (versi 1, perlu dikalibrasi)

Aturan ini diturunkan dari pengamatan data TrendHunter. Rumus aslinya ada di server mereka, jadi angka di bawah adalah titik awal.

| Filter | Aturan v1 |
|---|---|
| **Siap Affiliate** | harga Rp30.000–150.000, rating ≥ 4,7, terjual ≥ 10 |
| **Baru Meledak** | skor 0–100 ≥ 60. Skor dari: pertumbuhan terjual 7 dan 30 hari relatif terhadap total terjual, ulasan ≤ 1.000, lolos Waspada. Sebelum ada riwayat 30 hari, skor dihitung dari rasio terjual per bulan terhadap total |
| **Pesaing Sepi** | jumlah toko dengan produk serupa ≤ 3. Kemiripan dihitung dari judul dan kategori (pg_trgm). Dibuat lebih ketat dari TrendHunter, di mana 99% produk lolos |
| **Musim Berikutnya** | produk punya tag musim dari aturan kata kunci dan kategori yang disimpan di tabel, bisa diubah admin |
| **Waspada** | terjual dan ulasan tidak konsisten, misalnya terjual besar tetapi ulasan 0, atau pertumbuhan 0 berminggu-minggu padahal terjual besar, atau rating rendah dengan terjual sangat besar |

Estimasi terjual per bulan: sebelum ada riwayat, memakai persentase dari total terjual. Setelah ada 30 hari snapshot, memakai selisih nyata dan menggantikan estimasi.

## 7. Arsitektur dan tools

```
Apify (scraper Shopee + TikTok Shop)
   ↓ dijadwalkan oleh Supabase pg_cron → Edge Function
Webhook hasil → Edge Function → upsert ke Postgres
   ↓
Supabase Postgres (products, snapshots, filter dihitung di SQL)
   ↓
Next.js di picnicclub.id (halaman anggota, dinamis, bukan ISR publik)
   ↓
Claude API (analisis dan AI Agency)
```

| Kebutuhan | Tool |
|---|---|
| Ambil data | Apify (actor dipilih di Fase 0) |
| Simpan data | Supabase Postgres |
| Jadwal | Supabase `pg_cron` + Edge Function |
| Tabel dan filter | TanStack Table, filter di sisi database |
| Grafik | Recharts |
| Gambar produk | loader gambar kustom yang sudah ada (kuota optimizer Vercel habis) |
| AI | Claude API: model kecil untuk analisis rutin, model besar untuk AI Agency |
| Akses | Login dan level anggota yang sudah ada |

## 8. Model data (Supabase)

- `products`: platform, id produk di platform, judul, kategori, harga, harga asli, terjual, rating, ulasan, nama dan jenis seller, lokasi, gambar, url, kolom turunan (skor breakout, sweet spot, level persaingan, tag musim, risiko), `first_seen_at`, `last_scraped_at`. Unik pada (platform, id produk).
- `product_snapshots`: product_id, waktu, harga, terjual, ulasan, rating. Satu baris per produk per scrape.
- `scrape_runs`: sumber, mulai, selesai, jumlah produk, status, biaya, pesan galat.
- `seasonal_campaigns` dan `seasonal_rules`.
- `watchlist`: user_id, product_id, catatan.
- `link_analyses`: url dinormalisasi, hasil, waktu (untuk cache).
- `ai_runs`, `token_balances`, `token_ledger` (Fase 3).

**Keamanan data.** RLS aktif di semua tabel. Anggota hanya membaca `products`, `snapshots`, dan data miliknya sendiri. Penulisan produk hanya lewat Edge Function dengan kunci server.

## 9. Pipeline data

- **Jadwal awal:** produk teratas (±1.000, yang sedang naik) harian, sisanya mingguan.
- Setiap run mencatat jumlah produk, durasi, dan biaya di `scrape_runs`.
- Kalau run gagal atau jumlah produknya anjlok lebih dari 50% dari run sebelumnya, admin mendapat peringatan (email atau halaman status admin).
- Data lama tidak dihapus; snapshot disimpan untuk grafik. Evaluasi ukuran tabel setelah 3 bulan.

## 10. Keamanan, privasi, dan legal

- Token Apify dan kunci Claude hanya disimpan sebagai rahasia di Supabase atau Vercel sisi server. Tidak pernah ke browser, repo, atau chat. Kunci `service_role` dan token akses Supabase tidak boleh ada di Vercel.
- Webhook dari Apify diverifikasi dengan rahasia bersama.
- **Risiko legal:** scraping Shopee dan TikTok Shop melanggar syarat layanan mereka. Alternatif lebih aman adalah API resmi program affiliate (perlu dicek cakupan dan syaratnya di Fase 0). Keputusan sumber data ada di bagian 14.
- Tidak ada data pribadi pembeli yang diambil. Hanya data produk dan toko yang tampil publik.
- Pemantauan galat memakai log platform, bukan Sentry, sesuai kebijakan proyek.

## 11. Biaya (perkiraan, harus diverifikasi di Fase 0)

- Apify: paket berbayar sekitar $19–39 per bulan ditambah biaya scraper per 1.000 produk ($0,55–$5 untuk scraper umum).
- Skema refresh campuran (±43.000 hasil per bulan): sekitar $24–215, atau Rp0,4–3,5 juta per bulan, ditambah biaya paket.
- Analisis link: sekitar $16–150 per bulan kalau 1.000 anggota memakainya sekali sehari tanpa cache. Cache dan batas harian menekan angka ini.
- Claude API: belum dihitung. Harga terbaru harus dicek sebelum Fase 3, dan token berbayar dipakai agar biaya AI tertutup.
- Biaya Supabase dan Vercel tambahan diperkirakan kecil, tapi perlu dicek ukuran database setelah ada snapshot.

## 12. Metrik keberhasilan

| Metrik | Target awal |
|---|---|
| Anggota aktif mingguan di Riset | 30% dari anggota |
| Produk disimpan ke watchlist per anggota aktif | ≥ 3 per bulan |
| Kesegaran data (usia scrape terakhir untuk 1.000 produk teratas) | ≤ 36 jam |
| Keberhasilan run scrape | ≥ 95% |
| Biaya per anggota aktif per bulan | ditetapkan setelah Fase 0 |

## 13. Risiko

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Scraper berhenti bekerja karena halaman platform berubah | Data basi | Peringatan otomatis, siapkan scraper cadangan |
| Scraper tidak mendukung Shopee atau TikTok Shop Indonesia | Fitur tidak berjalan | Uji di Fase 0 sebelum bangun apa pun |
| Akun scraping diblokir atau ada teguran dari platform | Sumber data hilang | Pertimbangkan API resmi affiliate, jaga frekuensi wajar |
| Biaya Apify atau AI membengkak | Merugi | Batas harian, cache, token berbayar, pantau `scrape_runs` |
| Angka estimasi dianggap pasti | Anggota salah memilih produk | Label "estimasi" dan penjelasan singkat di UI |
| Filter Pesaing Sepi tidak selektif | Filter tidak berguna | Aturan lebih ketat dan dikalibrasi dengan data nyata |

## 14. Keputusan terbuka (perlu jawaban pemilik)

1. **Siapa yang boleh memakai?** Semua anggota, level tertentu, atau berbayar token?
2. **Sumber data:** scraping Apify, API resmi affiliate, atau campuran?
3. **Anggaran bulanan** untuk Apify dan Claude API yang bisa diterima.
4. **Nama menu** di picnicclub.id dan posisinya (misalnya "Riset" di dashboard anggota).

## 15. Rencana Fase 0 (uji coba Apify)

1. Pemilik membuat akun Apify sendiri (tanpa membagikan kata sandi atau token ke chat).
2. Pilih 2–3 scraper Shopee dan 2–3 scraper TikTok Shop dari daftar yang mendukung Indonesia.
3. Jalankan masing-masing untuk ±300 produk di jatah gratis $5.
4. Nilai: kelengkapan kolom (terjual, rating, ulasan, seller), ketepatan angka terjual, kecepatan, biaya per 1.000 produk, dukungan wilayah Indonesia.
5. Hasilnya: scraper terpilih, biaya nyata per bulan, dan keputusan lanjut atau berhenti.

**Kriteria lanjut ke Fase 1:** minimal 90% produk punya harga, terjual, rating, dan url yang benar, dan biaya bulanan sesuai anggaran yang disetujui.
