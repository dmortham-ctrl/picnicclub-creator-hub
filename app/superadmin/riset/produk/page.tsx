"use client";

import { ProductList } from "../product-list";

export default function RisetPage() {
  return (
    <>
      <div className="th-head">
        <h1>Riset Produk</h1>
        <p>Jelajahi semua produk Shopee dan TikTok Shop. Terjual per bulan dan omzet adalah <strong>estimasi</strong>, bukan laporan resmi.</p>
      </div>
      <ProductList />
    </>
  );
}
