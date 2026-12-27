import Link from "next/link";
import { SiteNav } from "../components/site-nav";
import { JoinEmbed } from "./join-embed";

const FORM_SRC =
  "https://docs.google.com/forms/d/e/1FAIpQLSftrMydNstjbpli7liWgbW3Zn5tzDOSDT3anlFC6R04woB-8Q/viewform?embedded=true";

export const metadata = {
  title: "Join Agency TikTok | Picnic Club",
  description:
    "Daftar jadi creator agency TikTok Picnic Club. Isi formulir pendaftaran, lalu konfirmasi ke admin lewat WhatsApp.",
  alternates: { canonical: "/join" },
};

export default function JoinPage() {
  return (
    <main className="legal-page">
      <SiteNav />
      <article className="legal">
        <div className="eyebrow">Picnic Club</div>
        <h1>Join Agency TikTok</h1>
        <p className="hero-copy">
          Isi formulir di bawah untuk gabung agency TikTok Picnic Club. Setelah kirim, kamu akan
          diminta konfirmasi ke admin lewat WhatsApp supaya pendaftaran cepat diproses.
        </p>

        <JoinEmbed
          formSrc={FORM_SRC}
          adminWa="6282353677282"
          title="Formulir Join Agency TikTok"
          waMessage={
            "Halo admin Picnic Club, saya baru saja mengisi formulir Join Agency TikTok.\nMohon dikonfirmasi ya. Terima kasih."
          }
        />

        <h2>Agency TikTok untuk kreator affiliate</h2>
        <p>
          Picnic Club adalah MCN dan komunitas creator commerce untuk affiliator TikTok Shop, dioperasikan oleh PT
          Trijata Kini Nusantara di Jakarta Selatan. Kami meraih <strong>Rising Star MCN 2026</strong> di Tokopedia |
          TikTok Shop Mega Summit 2026.
        </p>

        <h2>Syarat gabung</h2>
        <ul>
          <li>Akun TikTok dengan minimal 600 followers</li>
          <li>GMV minimal Rp1.000.000</li>
          <li>Berusia minimal 18 tahun dan berdomisili di Indonesia</li>
          <li>Aktif membuat konten atau LIVE</li>
          <li>Mau belajar, konsisten, dan mematuhi kebijakan platform</li>
        </ul>

        <h2>Yang kamu dapat</h2>
        <ul>
          <li>Training online rutin dan chat support dengan mentor</li>
          <li>Sample produk dan support manager</li>
          <li>Update hook dan ide konten</li>
          <li>Peluang support iklan dan campaign brand</li>
          <li>Networking, kopdar, reward, dan trip</li>
        </ul>

        <h2>Setelah formulir dikirim</h2>
        <ol>
          <li>Konfirmasi ke admin lewat WhatsApp.</li>
          <li>Tim kami memverifikasi data akunmu.</li>
          <li>Setujui permintaan penautan akun di TikTok. Permintaan berlaku 7 hari.</li>
          <li>Baca ketentuan bagi hasil sebelum menyetujuinya.</li>
        </ol>
        <p>
          Rincian bagi hasil dijelaskan admin sesuai program yang kamu ikuti. Mau tahu cara kerja MCN lebih dulu? Baca{" "}
          <Link href="/panduan/mcn-tiktok">MCN TikTok adalah</Link>. Belum jadi affiliator? Baca{" "}
          <Link href="/panduan/cara-daftar-affiliate-tiktok">cara daftar affiliate TikTok</Link>.
        </p>

        <hr />
        <p className="legal-contact">
          Ada pertanyaan sebelum mendaftar? Hubungi{" "}
          <a href="mailto:picnicclubcircle@gmail.com">picnicclubcircle@gmail.com</a> atau lihat{" "}
          <Link href="/creators">daftar creator</Link>.
        </p>
        <Link href="/" className="panel-back">← Kembali ke beranda</Link>
      </article>
    </main>
  );
}
