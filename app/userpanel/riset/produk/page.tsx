"use client";

import { ProductList } from "../product-list";

export default function RisetPage() {
  return (
    <>
      <div className="th-head">
        <h1>Riset Produk</h1>
        <p>Peringkat produk TikTok Shop dan Shopee, dengan komisinya.</p>
      </div>
      <ProductList />
    </>
  );
}
