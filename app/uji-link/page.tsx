import type { Metadata } from "next";

export const metadata: Metadata = { title: "Uji link", robots: { index: false, follow: false } };

const K = encodeURIComponent("tas selempang");

// Temporary page: which link opens the TikTok app's shop search with the words already typed in.
const LINKS: [string, string][] = [
  ["1. TikTok (skema tiktok), pencarian", `tiktok://search?keyword=${K}`],
  ["2. TikTok Indonesia (snssdk1180), pencarian", `snssdk1180://search?keyword=${K}`],
  ["3. TikTok global (snssdk1233), pencarian", `snssdk1233://search?keyword=${K}`],
  ["4. snssdk1180 hasil pencarian", `snssdk1180://search/result?keyword=${K}`],
  ["5. snssdk1233 hasil pencarian", `snssdk1233://search/result?keyword=${K}`],
  ["6. snssdk1180 pencarian toko", `snssdk1180://ec/search?keyword=${K}`],
  ["7. snssdk1233 pencarian toko", `snssdk1233://ec/search?keyword=${K}`],
  ["8. Android: paket TikTok Indonesia", `intent://search?keyword=${K}#Intent;scheme=snssdk1180;package=com.ss.android.ugc.trill;end`],
  ["9. Android: paket TikTok global", `intent://search?keyword=${K}#Intent;scheme=snssdk1233;package=com.zhiliaoapp.musically;end`],
  ["10. Web: pencarian umum", `https://www.tiktok.com/search?q=${K}`],
  ["11. Web: pencarian toko (yang sekarang)", `https://www.tiktok.com/shop/s/${K}`],
  ["12. Web: shop.tiktok.com", `https://shop.tiktok.com/search?q=${K}`],
];

export default function UjiLink() {
  return (
    <main style={{ maxWidth: 520, margin: "0 auto", padding: "24px 16px", fontFamily: "system-ui, sans-serif" }}>
      <h1 style={{ fontSize: 20 }}>Uji link TikTok Shop</h1>
      <p style={{ fontSize: 14, lineHeight: 1.5 }}>
        Buka halaman ini di browser HP (Safari atau Chrome), bukan dari dalam WhatsApp. Ketuk satu per satu dan catat nomor yang
        membuka aplikasi TikTok dengan kata kunci <b>tas selempang</b> sudah tertulis di kolom pencarian.
      </p>
      <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 10 }}>
        {LINKS.map(([label, href]) => (
          <li key={label}>
            <a href={href} style={{ display: "block", padding: "12px 14px", border: "1px solid #bbb", borderRadius: 10, color: "#2a2a8a", textDecoration: "none", fontSize: 14 }}>
              {label}
            </a>
          </li>
        ))}
      </ul>
    </main>
  );
}
