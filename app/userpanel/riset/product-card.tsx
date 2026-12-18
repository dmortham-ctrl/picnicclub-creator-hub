"use client";

import { productLink, productSearchTerm } from "@/lib/product-link";
import { TikTokSearchLink } from "./tiktok-search-link";
import { mcnPlatform, rankOf, type McnListKey } from "@/lib/riset-mcn";
import type { Product } from "./research-context";
import { commissionPerSale, commissionText, rupiah } from "./format";

type CardProps = { product: Product; list: McnListKey; category: string; saved: boolean; onSave: (p: Product) => void; onDetail: (p: Product) => void };

export function ProductCard({ product, list, category, saved, onSave, onDetail }: CardProps) {
  const { tabs, commission, perSale } = mcnPlatform(product.platform);
  const metric = tabs.find((item) => item.key === list.split("@")[0])?.metric ?? tabs[0].metric;
  const rank = rankOf(product, list, category);
  return (
    <article className="th-pcard">
      <button type="button" className="th-pimg" onClick={() => onDetail(product)} aria-label={`Detail ${product.title}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {product.image_url ? <img src={product.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="th-noimg">Tanpa gambar</span>}
        {rank !== undefined && <b className="th-badge-l">#{rank}</b>}
      </button>
      <div className="th-pbody">
        <h3 title={product.title}>{product.title}</h3>
        {product.shop_name && <p className="th-pcat">{product.shop_name}</p>}
        <p className="th-price"><strong>{rupiah(product.price_idr)}</strong></p>
        <dl className="th-stats">
          <div><dt>{metric}</dt><dd>{product.lists?.[list]?.value ?? "–"}</dd></div>
          <div><dt>{commission}</dt><dd>{commissionText(product)}</dd></div>
          <div><dt>{perSale}</dt><dd>{rupiah(commissionPerSale(product))}</dd></div>
        </dl>
        <div className="th-pactions">
          {product.product_url ? <ProductButton url={product.product_url} title={product.title} /> : <span className="th-btn is-off">Lihat produk</span>}
          <button type="button" className={`th-btn-o${saved ? " on" : ""}`} aria-pressed={saved} onClick={() => onSave(product)}>{saved ? "Tersimpan" : "Simpan"}</button>
        </div>
      </div>
    </article>
  );
}

export function ProductRow({ product, list, category, saved, onSave, onDetail }: CardProps) {
  const rank = rankOf(product, list, category);
  return (
    <tr>
      <td>
        <button type="button" className="th-rowprod" onClick={() => onDetail(product)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {product.image_url ? <img src={product.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" width={44} height={44} /> : <span className="th-noimg-s" />}
          <span><strong>{rank === undefined ? "" : `#${rank} `}{product.title}</strong><small>{product.shop_name ?? "–"}</small></span>
        </button>
      </td>
      <td className="n">{rupiah(product.price_idr)}</td>
      <td className="n">{product.lists?.[list]?.value ?? "–"}</td>
      <td className="n">{commissionText(product)}</td>
      <td className="n">{rupiah(commissionPerSale(product))}</td>
      <td className="n"><button type="button" className={`th-btn-o th-small${saved ? " on" : ""}`} aria-pressed={saved} onClick={() => onSave(product)}>{saved ? "Tersimpan" : "Simpan"}</button></td>
    </tr>
  );
}

/** "Lihat produk", or "Cari produk" when only a search for its name can be opened. */
export function ProductButton({ url, title }: { url: string; title: string }) {
  const link = productLink(url, title);
  if (link.isSearch) return <TikTokSearchLink className="th-btn" term={productSearchTerm(title)}>Cari produk</TikTokSearchLink>;
  return <a className="th-btn" href={link.href} target="_blank" rel="noopener noreferrer">Lihat produk</a>;
}
