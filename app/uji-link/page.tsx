import type { Metadata } from "next";

export const metadata: Metadata = { title: "Uji link", robots: { index: false, follow: false } };

const K = encodeURIComponent("tas selempang");

// Temporary page: which link opens the TikTok app's shop search with the words already typed in.
const LINKS: [string, string][] = [
  ["A. Pembanding (nomor 3 tadi)", `snssdk1233://search?keyword=${K}`],
  ["B. + tab=shop", `snssdk1233://search?keyword=${K}&tab=shop`],
  ["C. + search_tab=shop", `snssdk1233://search?keyword=${K}&search_tab=shop`],
  ["D. + type=shop", `snssdk1233://search?keyword=${K}&type=shop`],
  ["E. + search_type=product", `snssdk1233://search?keyword=${K}&search_type=product`],
  ["F. + tab_name=shop", `snssdk1233://search?keyword=${K}&tab_name=shop`],
  ["G. + enter_from=ecommerce", `snssdk1233://search?keyword=${K}&enter_from=ecommerce`],
  ["H. hasil pencarian + tab=shop", `snssdk1233://search/result?keyword=${K}&tab=shop`],
  ["I. ecom/search", `snssdk1233://ecom/search?keyword=${K}`],
  ["J. shop/search", `snssdk1233://shop/search?keyword=${K}`],
  ["K. ec_search", `snssdk1233://ec_search?keyword=${K}`],
  ["L. mall/search", `snssdk1233://mall/search?keyword=${K}`],
];

export default function UjiLink() {
  return (
    <main style={{ maxWidth: 520, margin: "0 auto", padding: "24px 16px", fontFamily: "system-ui, sans-serif" }}>
      <h1 style={{ fontSize: 20 }}>Uji link TikTok Shop</h1>
      <p style={{ fontSize: 14, lineHeight: 1.5 }}>
        Buka halaman ini di browser HP (Safari atau Chrome), bukan dari dalam WhatsApp. Ketuk satu per satu dan catat huruf yang
        membuka aplikasi TikTok dengan kata kunci <b>tas selempang</b> sudah tertulis di kolom pencarian <b>dan tab Toko/Shop sedang terbuka</b>.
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
