import Link from "next/link";
import { SiteNav } from "../../components/site-nav";
import { SiteFooter } from "../../components/site-footer";
import { TrackedLink, TrackView } from "../../components/analytics";
import { JsonLd, SITE_URL } from "../../components/json-ld";

const PATH = "/panduan/mcn-tiktok";
const SEO_TITLE = "MCN TikTok Adalah: Manfaat & Cara Gabung | Picnic Club";
const SEO_DESCRIPTION =
  "MCN TikTok adalah mitra yang mendampingi kreator TikTok Shop. Pahami manfaatnya, bagi komisi, cara gabung dan keluar, serta tips memilih MCN.";
const PUBLISHED = "2026-12-17";

// TikTok Shop by Tokopedia's own creator help articles, the source for the linking and commission steps.
const SOURCE_LINKING = "https://seller-id.tokopedia.com/university/essay?knowledge_id=1157536955696897";
const SOURCE_COMMISSION = "https://seller-id.tokopedia.com/university/essay?knowledge_id=1157533134063377";

export const metadata = {
  title: SEO_TITLE,
  description: SEO_DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: { title: SEO_TITLE, description: SEO_DESCRIPTION, url: PATH, type: "article" },
};

const articleLd = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "MCN TikTok Adalah: Pengertian, Manfaat, dan Cara Gabung",
  description: SEO_DESCRIPTION,
  inLanguage: "id-ID",
  datePublished: PUBLISHED,
  dateModified: PUBLISHED,
  mainEntityOfPage: `${SITE_URL}${PATH}`,
  author: { "@type": "Organization", name: "Picnic Club", url: SITE_URL },
  publisher: { "@type": "Organization", name: "Picnic Club", url: SITE_URL },
};

export default function McnTiktokPage() {
  return (
    <main className="legal-page">
      <JsonLd data={articleLd} />
      <TrackView />
      <SiteNav />
      <article className="legal article">
        <div className="eyebrow">Panduan Picnic Club</div>
        <h1>MCN TikTok Adalah: Pengertian, Manfaat, dan Cara Gabung</h1>
        <p className="legal-meta">Terakhir diperbarui Desember 2026.</p>

        <p>
          MCN TikTok adalah perusahaan atau tim yang mendampingi kreator agar kontennya berkembang dan penjualannya
          naik. MCN singkatan dari <em>Multi-Channel Network</em>. Di Indonesia, MCN juga sering disebut{" "}
          <strong>agency TikTok</strong>.
        </p>
        <p>
          Buat kamu yang jualan lewat konten dan LIVE di TikTok Shop, MCN bisa jadi teman bertumbuh. Sebelum gabung,
          pahami dulu cara kerjanya.
        </p>
        <p>
          Belum jadi affiliator? Baca dulu <Link href="/panduan/cara-daftar-affiliate-tiktok">cara daftar affiliate TikTok</Link>.
        </p>

        <h2>Apa Saja Manfaat Gabung MCN TikTok?</h2>
        <p>Dukungan tiap MCN berbeda, tetapi umumnya berupa:</p>
        <ul>
          <li><strong>Sampel produk</strong> untuk dibuat konten.</li>
          <li><strong>Pendampingan akun</strong>, mulai dari strategi konten sampai LIVE.</li>
          <li><strong>Edukasi</strong>, misalnya training rutin dan update ide konten.</li>
          <li><strong>Akses ke brand</strong> lewat campaign dan kolaborasi.</li>
          <li><strong>Komunitas</strong>, supaya kamu tidak belajar sendirian.</li>
        </ul>

        <h2>Bagaimana Pembagian Komisinya?</h2>
        <p>
          MCN umumnya dibayar dari bagi hasil komisi. Kamu menyetujui persentasenya lewat aplikasi TikTok.
        </p>
        <p>
          Contoh: komisi kamu Rp200.000 dan porsi MCN 10%. MCN menerima Rp20.000, kamu menerima Rp180.000. Angka 10%
          hanya contoh, tiap MCN punya ketentuan sendiri.
        </p>
        <p>
          <strong>Penting:</strong> baca persentase dan masa berlakunya sebelum menyetujui. Perjanjian bagi hasil hanya
          bisa diubah atau dibatalkan kalau MCN juga setuju.
        </p>

        <h2>Cara Gabung MCN TikTok</h2>
        <ol>
          <li>Hubungi MCN pilihanmu dan isi data pendaftaran.</li>
          <li>MCN mengirim <strong>permintaan penautan akun</strong> ke akun TikTok kamu.</li>
          <li>Buka notifikasinya, misalnya lewat <strong>TikTok Shop &gt; Kemitraan &gt; Permintaan Penautan Akun</strong>.</li>
          <li>Periksa nama MCN, lalu setujui atau tolak.</li>
          <li>Kalau ada <strong>permintaan bagi hasil</strong>, baca ketentuannya sebelum menerima.</li>
        </ol>
        <p>Permintaan penautan kedaluwarsa setelah 7 hari. Kalau terlewat, minta MCN mengirim ulang.</p>

        <h2>Cara Keluar dari MCN</h2>
        <p>
          Buka <strong>TikTok Shop Creator Center &gt; Kemitraan &gt; Lihat Detail &gt; Batalkan Tautan</strong>, lalu
          tulis alasannya.
        </p>
        <p>
          MCN punya waktu 7 hari untuk menjawab. Kalau ditolak atau tidak dijawab, kamu bisa mengajukan sekali lagi.
          Kalau permintaan kedua tidak dijawab dalam 7 hari, akunmu otomatis terlepas. Kalau masih tertaut, hubungi
          layanan bantuan TikTok.
        </p>

        <h2>Tips Memilih MCN TikTok</h2>
        <ul>
          <li>Tanyakan persentase bagi hasil, masa berlaku, dan cara berhenti.</li>
          <li>Minta penjelasan dukungan apa saja yang benar-benar kamu dapat.</li>
          <li>Penautan dilakukan lewat aplikasi. <strong>Jangan berikan password atau kode OTP</strong> kepada siapa pun.</li>
          <li>Hati-hati kalau diminta membayar di muka.</li>
          <li>Cek rekam jejak dan penghargaannya.</li>
        </ul>

        <h2>Picnic Club, MCN TikTok untuk Creator Affiliate</h2>
        <p>
          <Link href="/">Picnic Club</Link> adalah MCN dan komunitas creator commerce yang berdiri sejak Mei 2026,
          dibangun oleh praktisi konten dan affiliate marketing. Kami meraih <strong>Rising Star MCN 2026</strong> di
          Tokopedia | TikTok Shop Mega Summit 2026.
        </p>
        <p>
          <strong>Yang kamu dapat:</strong> training online rutin, chat support dengan mentor, sample produk, support
          manager, peluang support iklan, networking dan kopdar, serta reward dan trip.
        </p>
        <p><strong>Syarat gabung:</strong></p>
        <ul>
          <li>Akun TikTok minimal 600 followers</li>
          <li>GMV minimal Rp1.000.000</li>
          <li>Usia minimal 18 tahun dan berdomisili di Indonesia</li>
          <li>Aktif membuat konten atau LIVE</li>
          <li>Mau belajar, konsisten, dan mematuhi kebijakan platform</li>
        </ul>
        <p>
          <TrackedLink ctaKey="guide_join_tiktok" href="/join" className="button-lime article-cta">Daftar Join Agency TikTok Picnic Club</TrackedLink>
        </p>

        <h2>Pertanyaan yang Sering Ditanyakan</h2>
        <h3>MCN TikTok itu singkatan dari apa?</h3>
        <p><em>Multi-Channel Network</em>, yaitu jaringan yang mendampingi banyak kreator sekaligus.</p>
        <h3>Apakah MCN sama dengan agency TikTok?</h3>
        <p>
          Sehari-hari sering disamakan. Pastikan saja yang ditawarkan sesuai kebutuhanmu: affiliate TikTok Shop, atau
          LIVE dengan hadiah penonton.
        </p>
        <h3>Berapa potongan MCN?</h3>
        <p>Tiap MCN berbeda. Di Picnic Club, rincian bagi hasil dijelaskan admin sesuai program yang kamu ikuti.</p>
        <h3>Apakah followers kecil bisa gabung?</h3>
        <p>Tergantung MCN. Picnic Club menerima mulai 600 followers dengan GMV minimal Rp1.000.000.</p>

        <hr />
        <p className="legal-contact">
          Sumber: panduan TikTok Shop by Tokopedia tentang{" "}
          <a href={SOURCE_LINKING} rel="noopener" target="_blank">penautan MCN</a> dan{" "}
          <a href={SOURCE_COMMISSION} rel="noopener" target="_blank">bagi komisi</a>.
        </p>
        <Link href="/" className="panel-back">← Kembali ke beranda</Link>
      </article>
      <SiteFooter />
    </main>
  );
}
