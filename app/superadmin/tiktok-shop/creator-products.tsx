"use client";

import { useState } from "react";
import type { CreatorProduct } from "@/lib/tiktok-creator-products";

type Result = { category: { name: string }; products: CreatorProduct[] };

const number = (value: number | null) => (value === null ? "–" : value.toLocaleString("id-ID"));
const money = (value: string | null, currency: string) => (value === null ? "–" : `${currency === "IDR" ? "Rp" : currency} ${Number(value).toLocaleString("id-ID")}`);

export function CreatorProducts() {
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/superadmin/tiktok-creator/products");
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body?.error ?? `HTTP ${response.status}`);
      setResult(body as Result);
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <p className="hero-copy">Tes satu kategori: 100 produk terlaris Komputer &amp; Peralatan Kantor. Tidak disimpan ke Riset Produk.</p>
      <button type="button" className="button-dark" disabled={loading} onClick={load}>{loading ? "Mengambil..." : "Tes ambil produk"}</button>
      {error && <p className="cms-message" role="alert">{error}</p>}
      {result && (
        <>
          <p className="stat-hint">{result.products.length} produk dari TikTok.</p>
          <div className="stat-wrap">
            <table className="tts-table">
              <thead>
                <tr><th>No</th><th>Foto</th><th>Produk</th><th>Toko</th><th className="n">Harga mulai</th><th className="n">Komisi</th><th className="n">Terjual</th><th>Wilayah</th><th>Kategori</th></tr>
              </thead>
              <tbody>
                {result.products.map((product, index) => (
                  <tr key={product.id}>
                    <td>{index + 1}</td>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <td>{product.image ? <img src={product.image} alt="" width={44} height={44} loading="lazy" referrerPolicy="no-referrer" /> : "–"}</td>
                    <td>{product.link ? <a href={product.link} target="_blank" rel="noopener noreferrer">{product.title}</a> : product.title}</td>
                    <td>{product.shop}</td>
                    <td className="n">{money(product.price, product.currency)}</td>
                    <td className="n">{product.commission === null ? "–" : `${product.commission.toLocaleString("id-ID")}%`}</td>
                    <td className="n">{number(product.sold)}</td>
                    <td>{product.region}</td>
                    <td>{product.category}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
