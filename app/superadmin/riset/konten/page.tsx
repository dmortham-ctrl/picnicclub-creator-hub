"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useResearch } from "../research-context";
import { leafCategory, rupiah } from "../format";

function Inner() {
  const params = useSearchParams();
  const { products } = useResearch();
  const picked = products.find((product) => product.id === params.get("produk"));
  return (
    <>
      <div className="th-head">
        <h1>Konten</h1>
        <p>Dari produk yang menang ke naskah video, caption, dan ide hook. Tahap berikutnya.</p>
      </div>
      {picked && (
        <section className="th-card">
          <p className="th-label">Produk dipilih</p>
          <h3>{picked.title}</h3>
          <p className="th-muted">{leafCategory(picked.category) ?? "–"} · {rupiah(picked.price_idr)}</p>
        </section>
      )}
      <section className="th-soon">
        <h3>Segera hadir</h3>
        <ul>
          <li>Naskah video pendek 15–30 detik dengan hook, isi, dan ajakan beli</li>
          <li>Caption dan hashtag untuk TikTok dan Instagram</li>
          <li>Saran sudut pandang: unboxing, review jujur, perbandingan harga</li>
        </ul>
        <p className="th-muted">Fitur ini butuh layanan AI berbayar, jadi dibangun setelah sumber data produk beres.</p>
        <Link href="/superadmin/riset/produk" className="th-btn">Kembali ke Riset</Link>
      </section>
    </>
  );
}

export default function KontenPage() {
  return (
    <Suspense fallback={<p className="th-state">Memuat...</p>}>
      <Inner />
    </Suspense>
  );
}
