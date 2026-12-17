import Link from "next/link";
import { SiteNav } from "../../components/site-nav";
import { SiteFooter } from "../../components/site-footer";
import { TrackedLink, TrackView } from "../../components/analytics";
import { JsonLd, SITE_URL } from "../../components/json-ld";

const PATH = "/panduan/affiliator-adalah";
const SEO_TITLE = "Affiliator Adalah: Arti, Tugas & Cara Mulai | Picnic Club";
const SEO_DESCRIPTION =
  "Affiliator adalah orang yang mempromosikan produk dan dibayar komisi. Pahami cara kerja, penghasilan, bedanya dengan reseller, dan cara memulainya.";
const PUBLISHED = "2026-12-17";

// Official pages behind the TikTok and Shopee statements below; re-check them before updating the text.
const SOURCE_TIKTOK = "https://seller-id.tokopedia.com/university/essay?knowledge_id=6837812658128641";
const SOURCE_SHOPEE = "https://help.shopee.co.id/portal/4/article/72053-%5BShopee-Affiliate-Program%5D-Apa-itu-Shopee-Affiliate-Program";
const SOURCE_SHOPEE_TERMS = "https://help.shopee.co.id/portal/4/article/71217-Syarat-dan-Ketentuan-Program-Afiliasi-Shopee-untuk-Individu";

export const metadata = {
  title: SEO_TITLE,
  description: SEO_DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: { title: SEO_TITLE, description: SEO_DESCRIPTION, url: PATH, type: "article" },
};

const articleLd = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Affiliator Adalah: Arti, Tugas, dan Cara Mulai",
  description: SEO_DESCRIPTION,
  inLanguage: "id-ID",
  datePublished: PUBLISHED,
  dateModified: PUBLISHED,
  mainEntityOfPage: `${SITE_URL}${PATH}`,
  author: { "@type": "Organization", name: "Picnic Club", url: SITE_URL },
  publisher: { "@type": "Organization", name: "Picnic Club", url: SITE_URL },
};

export default function AffiliatorAdalahPage() {
  return (
    <main className="legal-page">
      <JsonLd data={articleLd} />
      <TrackView />
      <SiteNav />
      <article className="legal article">
        <div className="eyebrow">Panduan Picnic Club</div>
        <h1>Affiliator Adalah: Arti, Tugas, dan Cara Mulai</h1>
        <p className="legal-meta">Terakhir diperbarui Desember 2026.</p>

        <p>
          Affiliator adalah orang yang mempromosikan produk milik penjual lain dan mendapat <strong>komisi</strong>{" "}
          setiap kali ada pembelian lewat tautan atau kontennya. Banyak juga yang menyebutnya <em>affiliate</em>.
        </p>
        <p>Modalnya konten. Kamu tidak perlu menyetok barang, mengemas, atau mengirim pesanan.</p>

        <h2>Apa Tugas Affiliator?</h2>
        <ul>
          <li>Memilih produk yang cocok dengan audiensnya</li>
          <li>Membuat video pendek, LIVE, atau unggahan ulasan</li>
          <li>Memasang tautan atau keranjang produk</li>
          <li>Memantau konten mana yang menghasilkan penjualan</li>
        </ul>

        <h2>Bagaimana Cara Kerjanya?</h2>
        <ol>
          <li>Daftar program affiliate di platform, misalnya TikTok Shop atau Shopee.</li>
          <li>Pilih produk, lalu buat konten dengan tautan affiliate.</li>
          <li>Pembeli membeli lewat tautan itu.</li>
          <li>Komisi masuk ke akunmu sesuai ketentuan platform.</li>
        </ol>

        <h2>Berapa Penghasilan Affiliator?</h2>
        <p>
          Affiliator <strong>tidak punya gaji tetap</strong>. Penghasilan bergantung pada nilai penjualan dan persentase
          komisi.
        </p>
        <p>
          Contoh: harga produk Rp100.000 dengan komisi 10%, artinya Rp10.000 per barang. Kalau terjual 100 barang,
          komisinya Rp1.000.000. Angka 10% hanya contoh, tiap produk berbeda.
        </p>
        <p>Jumlah yang kamu terima bisa berkurang karena pajak, bagi hasil dengan MCN, atau pesanan yang dibatalkan.</p>

        <h2>Bedanya Affiliator, Influencer, dan Reseller</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">Peran</th>
              <th scope="col">Dibayar dari</th>
              <th scope="col">Perlu stok barang?</th>
            </tr>
          </thead>
          <tbody>
            <tr><th scope="row">Affiliator</th><td>Komisi penjualan</td><td>Tidak</td></tr>
            <tr><th scope="row">Influencer</th><td>Biasanya tarif per konten</td><td>Tidak</td></tr>
            <tr><th scope="row">Reseller</th><td>Selisih harga jual</td><td>Umumnya ya</td></tr>
          </tbody>
        </table>
        <p>Satu orang bisa menjalani lebih dari satu peran.</p>

        <h2>Affiliator TikTok dan Affiliator Shopee</h2>
        <p>
          <strong>Affiliator TikTok</strong> mempromosikan produk TikTok Shop by Tokopedia. Untuk menjadi Kreator
          Afiliasi, kamu perlu minimal <strong>600 followers</strong> dan berusia minimal <strong>18 tahun</strong>.
          Selengkapnya di <Link href="/panduan/cara-daftar-affiliate-tiktok">cara daftar affiliate TikTok</Link>.
        </p>
        <p>
          <strong>Affiliator Shopee</strong> membagikan tautan produk di media sosial, Shopee Video, atau Shopee Live.
          Pendaftarannya lewat kolom pencarian di aplikasi Shopee, tab <strong>Saya</strong>, atau situs Shopee
          Affiliate. Untuk pencairan komisi, affiliator perorangan diminta menyerahkan KTP dan/atau NPWP.
        </p>

        <h2>Cara Memulai Jadi Affiliator</h2>
        <ol>
          <li>Pilih satu platform dulu.</li>
          <li>Tentukan niche yang kamu pahami, misalnya fashion atau skincare.</li>
          <li>Buat konten jujur dari pengalaman memakai produk.</li>
          <li>Unggah rutin, lalu ulangi format yang paling banyak menghasilkan.</li>
        </ol>
        <p>Hati-hati dengan tawaran yang meminta bayaran di muka, password, atau kode OTP.</p>

        <h2>Ingin Tumbuh Bareng Komunitas?</h2>
        <p>
          Picnic Club adalah <Link href="/panduan/mcn-tiktok">MCN TikTok</Link> dan agency Shopee untuk creator
          affiliate, dengan training, mentor, dan sample produk. Untuk agency TikTok, syaratnya antara lain 600
          followers dan GMV minimal Rp1.000.000.
        </p>
        <p className="article-ctas">
          <TrackedLink ctaKey="guide_join_tiktok" href="/join" className="button-lime article-cta">Join Agency TikTok</TrackedLink>
          <TrackedLink ctaKey="guide_join_shopee" href="/join-shopee" className="button-lime article-cta">Join Agency Shopee</TrackedLink>
        </p>

        <h2>Pertanyaan yang Sering Ditanyakan</h2>
        <h3>Apakah affiliator itu pekerjaan?</h3>
        <p>Bisa jadi pekerjaan utama atau sampingan. Penghasilannya tidak tetap.</p>
        <h3>Apakah butuh modal?</h3>
        <p>Tidak perlu modal stok. Tetap butuh ponsel, kuota, dan waktu.</p>
        <h3>Apa beda affiliate dan affiliator?</h3>
        <p>
          <em>Affiliate</em> biasanya merujuk ke programnya, <em>affiliator</em> ke orangnya. Sehari-hari keduanya sering
          dipakai bergantian.
        </p>

        <hr />
        <p className="legal-contact">
          Sumber: <a href={SOURCE_TIKTOK} rel="noopener" target="_blank">panduan kreator afiliasi TikTok Shop</a>,{" "}
          <a href={SOURCE_SHOPEE} rel="noopener" target="_blank">Pusat Bantuan Shopee</a>, dan{" "}
          <a href={SOURCE_SHOPEE_TERMS} rel="noopener" target="_blank">syarat afiliasi Shopee</a>.
        </p>
        <Link href="/" className="panel-back">← Kembali ke beranda</Link>
      </article>
      <SiteFooter />
    </main>
  );
}
