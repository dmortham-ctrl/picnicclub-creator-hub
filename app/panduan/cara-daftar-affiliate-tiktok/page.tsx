import Link from "next/link";
import { SiteNav } from "../../components/site-nav";
import { SiteFooter } from "../../components/site-footer";
import { TrackedLink, TrackView } from "../../components/analytics";
import { JsonLd, SITE_URL } from "../../components/json-ld";

const PATH = "/panduan/cara-daftar-affiliate-tiktok";
const SEO_TITLE = "Cara Daftar Affiliate TikTok: Syarat & Langkah | Picnic Club";
const SEO_DESCRIPTION =
  "Cara daftar affiliate TikTok: syarat 600 followers dan usia 18 tahun, langkah di aplikasi, verifikasi KTP, sampai pajak komisi mulai 2027.";
const PUBLISHED = "2026-12-17";

// TikTok Shop by Tokopedia's own creator help articles. The requirements and the tax rule
// change from time to time, so re-check these two before updating the text.
const SOURCE_SIGNUP = "https://seller-id.tokopedia.com/university/essay?knowledge_id=6837812658128641";
const SOURCE_TAX = "https://seller-id.tokopedia.com/university/essay?knowledge_id=2130568650606357";

export const metadata = {
  title: SEO_TITLE,
  description: SEO_DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: { title: SEO_TITLE, description: SEO_DESCRIPTION, url: PATH, type: "article" },
};

const articleLd = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Cara Daftar Affiliate TikTok: Syarat, Langkah, dan Pajak 2027",
  description: SEO_DESCRIPTION,
  inLanguage: "id-ID",
  datePublished: PUBLISHED,
  dateModified: PUBLISHED,
  mainEntityOfPage: `${SITE_URL}${PATH}`,
  author: { "@type": "Organization", name: "Picnic Club", url: SITE_URL },
  publisher: { "@type": "Organization", name: "Picnic Club", url: SITE_URL },
};

export default function DaftarAffiliateTiktokPage() {
  return (
    <main className="legal-page">
      <JsonLd data={articleLd} />
      <TrackView />
      <SiteNav />
      <article className="legal article">
        <div className="eyebrow">Panduan Picnic Club</div>
        <h1>Cara Daftar Affiliate TikTok: Syarat, Langkah, dan Pajak 2027</h1>
        <p className="legal-meta">Terakhir diperbarui Desember 2026.</p>

        <p>
          Cara daftar affiliate TikTok dilakukan langsung dari aplikasi TikTok. Setelah terdaftar, kamu bisa mendapat
          komisi dengan mempromosikan produk TikTok Shop by Tokopedia.
        </p>
        <p>
          Masih baru dengan istilahnya? Baca dulu <Link href="/panduan/affiliator-adalah">apa itu affiliator</Link>.
        </p>

        <h2>Syarat Daftar Affiliate TikTok</h2>
        <ul>
          <li>Akun TikTok punya <strong>minimal 600 followers</strong></li>
          <li>Usia <strong>minimal 18 tahun</strong></li>
          <li>Pernah mengunggah video dalam <strong>28 hari terakhir</strong></li>
          <li>Konten jualanmu mematuhi Pedoman Komunitas TikTok</li>
          <li>Izin e-commerce belum pernah dicabut TikTok Shop</li>
          <li>Akun TikTok Shop yang tertaut tidak punya risiko pelanggaran</li>
          <li>Bukan akun pemerintah, politikus, atau partai politik</li>
        </ul>

        <h2>Cara Daftar Affiliate TikTok di HP</h2>
        <ol>
          <li>Buka profil TikTok, lalu ketuk tombol di kanan atas.</li>
          <li>Pilih <strong>TikTok Studio</strong>.</li>
          <li>Di menu <strong>Monetisasi</strong>, pilih <strong>Shop | Tokopedia untuk Kreator</strong>.</li>
          <li>Ikuti halaman pendaftaran yang muncul. Jenisnya ditentukan oleh jumlah followers kamu.</li>
        </ol>

        <h2>Link-Share Only atau Kreator Afiliasi?</h2>
        <ul>
          <li><strong>Link-Share Only:</strong> kamu mendapat komisi lewat tautan afiliasi. Fiturnya lebih terbatas.</li>
          <li>
            <strong>Kreator Afiliasi:</strong> komisi bisa dari video, LIVE, etalase, dan tautan. Kamu juga bisa
            meminta <strong>sampel gratis</strong> ke seller.
          </li>
        </ul>

        <h2>Verifikasi Identitas</h2>
        <p>Sebelum jualan atau menarik komisi, kamu perlu verifikasi:</p>
        <ol>
          <li>Pindai <strong>KTP</strong> (WNI) atau paspor.</li>
          <li>Isi alamat sesuai identitas.</li>
          <li>Kirim informasi pajak. Untuk WNA, NPWP wajib.</li>
        </ol>
        <p>Kalau diminta unggah dokumen, gunakan PDF, JPG, atau PNG di bawah 5 MB.</p>
        <p>
          <strong>Penting:</strong> isi informasi pajak dalam 30 hari setelah jadi kreator afiliasi. Kalau tidak,
          penarikan komisi ke rekening diblokir.
        </p>

        <h2>Pajak Komisi Affiliate Mulai 2027</h2>
        <p>
          Mulai <strong>1 Januari 2027</strong>, platform memotong PPh Pasal 22 sebesar <strong>0,5%</strong> dari
          komisi affiliate.
        </p>
        <p>
          Kreator perorangan dengan penghasilan <strong>tidak lebih dari Rp500 juta setahun</strong> bisa bebas
          potongan, asalkan mengirim <strong>surat pernyataan</strong>. Caranya:
        </p>
        <p>
          <strong>
            Affiliate Creator Center &gt; Pengaturan &gt; Pusat Verifikasi &gt; Informasi Pajak &amp; Surat Pernyataan
          </strong>
        </p>
        <p>Surat sudah bisa dikirim sejak 10 Desember 2026, dalam bentuk PDF di bawah 10 MB.</p>

        <h2>Tips untuk Pemula</h2>
        <ul>
          <li>Pilih satu atau dua niche supaya kontenmu konsisten.</li>
          <li>Coba dulu produknya, lalu ceritakan dengan jujur.</li>
          <li>Unggah rutin dan pelajari video mana yang menghasilkan penjualan.</li>
          <li>Hati-hati kalau ada yang meminta bayaran, password, atau kode OTP untuk &quot;mendaftarkan&quot; kamu.</li>
        </ul>

        <h2>Butuh Teman Bertumbuh?</h2>
        <p>
          Picnic Club adalah <Link href="/panduan/mcn-tiktok">MCN TikTok</Link> untuk creator affiliate, dengan
          training rutin, mentor, dan sample produk. Syaratnya antara lain minimal 600 followers dan GMV Rp1.000.000.
        </p>
        <p>
          <TrackedLink ctaKey="guide_join_tiktok" href="/join" className="button-lime article-cta">Daftar Join Agency TikTok</TrackedLink>
        </p>

        <h2>Pertanyaan yang Sering Ditanyakan</h2>
        <h3>Apakah bisa daftar kalau followers kurang dari 600?</h3>
        <p>Belum bisa sebagai Kreator Afiliasi. Kembangkan akunmu dulu.</p>
        <h3>Apakah harus punya NPWP?</h3>
        <p>
          Untuk WNI, identitas yang diminta adalah KTP. NPWP disebut wajib untuk WNA. Informasi pajak tetap harus
          diisi.
        </p>
        <h3>Kalau followers turun, apakah statusnya dicabut?</h3>
        <p>Tidak. Fitur Kreator Afiliasi tetap bisa dipakai.</p>

        <hr />
        <p className="legal-contact">
          Sumber: panduan TikTok Shop by Tokopedia tentang{" "}
          <a href={SOURCE_SIGNUP} rel="noopener" target="_blank">pendaftaran kreator afiliasi</a> dan{" "}
          <a href={SOURCE_TAX} rel="noopener" target="_blank">PPh Pasal 22</a>.
        </p>
        <Link href="/" className="panel-back">← Kembali ke beranda</Link>
      </article>
      <SiteFooter />
    </main>
  );
}
