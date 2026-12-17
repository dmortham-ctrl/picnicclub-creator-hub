"use client";

import { productLink } from "@/lib/product-link";
import type { Product } from "./research-context";
import { CAMPAIGN_ICON, countShort, leafCategory, platformName, rupiah, rupiahShort, salesOf } from "./format";
import { trendBadge } from "@/lib/research";

type CardProps = {
  product: Product;
  saved: boolean;
  campaignName: Record<string, string>;
  onSave: (product: Product) => void;
  onDetail: (product: Product) => void;
};

export function Tags({ product, campaignName }: { product: Product; campaignName: Record<string, string> }) {
  return (
    <div className="th-tags">
      {product.is_breakout && <span className="th-tag t-breakout" title={`Skor ${product.breakout_score}`}>🚀 Baru Meledak</span>}
      {product.is_sweet_spot && <span className="th-tag t-sweet">🎯 Siap Affiliate</span>}
      {product.is_low_competition && <span className="th-tag t-sepi">💎 Pesaing Sepi ({product.competitor_shops ?? 0} toko)</span>}
      {product.seasonal_tag && <span className="th-tag t-season">{CAMPAIGN_ICON[product.seasonal_tag] ?? "📅"} {campaignName[product.seasonal_tag] ?? product.seasonal_tag}</span>}
      {product.is_risky && <span className="th-tag t-risk" title={product.risk_reason ?? ""}>🛡️ Waspada</span>}
    </div>
  );
}

export function ProductCard({ product, saved, campaignName, onSave, onDetail }: CardProps) {
  const badge = trendBadge(product);
  const sales = salesOf(product);
  const discounted = product.original_price_idr !== null && product.price_idr !== null && product.original_price_idr > product.price_idr;
  return (
    <article className="th-pcard">
      <button type="button" className="th-pimg" onClick={() => onDetail(product)} aria-label={`Detail ${product.title}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {product.image_url ? <img src={product.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="th-noimg">Tanpa gambar</span>}
        {badge && <b className="th-badge-l">{badge}</b>}
        <b className={`th-badge-r p-${product.platform}`}>{platformName(product.platform)}</b>
      </button>
      <div className="th-pbody">
        <h3 title={product.title}>{product.title}</h3>
        {leafCategory(product.category) && <p className="th-pcat">{leafCategory(product.category)}</p>}
        <Tags product={product} campaignName={campaignName} />
        <p className="th-price">
          <strong>{rupiah(product.price_idr)}</strong>
          {discounted && <s>{rupiah(product.original_price_idr)}</s>}
        </p>
        <dl className="th-stats">
          <div><dt>{sales.monthly ? "Terjual per bulan" : "Terjual total"}</dt><dd>{sales.text}</dd></div>
          <div><dt>{sales.monthly ? "Estimasi pendapatan" : "Estimasi omzet total"}</dt><dd>{rupiahShort(sales.revenue)}</dd></div>
          {product.commission_percent ? (
            <>
              <div><dt>Komisi affiliate</dt><dd>{String(product.commission_percent).replace(".", ",")}%</dd></div>
              <div><dt>Komisi per penjualan</dt><dd>{rupiah(product.price_idr === null ? null : (product.price_idr * product.commission_percent) / 100)}</dd></div>
            </>
          ) : (
            <>
              <div><dt>Rating</dt><dd>{product.rating === null ? "–" : product.rating}{product.review_count ? <small> ({countShort(product.review_count)})</small> : null}</dd></div>
              <div><dt>Skor potensi</dt><dd>{product.breakout_score}</dd></div>
            </>
          )}
        </dl>
        <div className="th-pactions">
          {product.product_url ? <ProductButton url={product.product_url} title={product.title} /> : <span className="th-btn is-off">Lihat produk</span>}
          <button type="button" className={`th-btn-o${saved ? " on" : ""}`} aria-pressed={saved} onClick={() => onSave(product)}>{saved ? "Tersimpan" : "Simpan"}</button>
        </div>
      </div>
    </article>
  );
}

export function ProductRow({ product, saved, campaignName, onSave, onDetail }: CardProps) {
  const sales = salesOf(product);
  return (
    <tr>
      <td>
        <button type="button" className="th-rowprod" onClick={() => onDetail(product)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {product.image_url ? <img src={product.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" width={44} height={44} /> : <span className="th-noimg-s" />}
          <span><strong>{product.title}</strong><small>{leafCategory(product.category) ?? "–"} · {platformName(product.platform)}</small></span>
        </button>
        <Tags product={product} campaignName={campaignName} />
      </td>
      <td className="n">{rupiah(product.price_idr)}</td>
      <td className="n">{sales.text.replace(/^\+/, "")}{sales.monthly ? "" : <small title="Total sejak produk dijual"> total</small>}</td>
      <td className="n">{rupiahShort(sales.revenue)}</td>
      <td className="n">{product.growth_percent === null ? "–" : `${product.growth_percent >= 0 ? "+" : ""}${Math.round(product.growth_percent)}%`}</td>
      <td className="n">{product.rating ?? "–"}</td>
      <td className="n"><b className="th-score">{product.breakout_score}</b></td>
      <td className="n"><button type="button" className={`th-btn-o${saved ? " on" : ""}`} aria-pressed={saved} onClick={() => onSave(product)}>{saved ? "Tersimpan" : "Simpan"}</button></td>
    </tr>
  );
}

/** "Lihat produk", or "Cari produk" when only a search for its name can be opened. */
export function ProductButton({ url, title }: { url: string; title: string }) {
  const link = productLink(url, title);
  return <a className="th-btn" href={link.href} target="_blank" rel="noopener noreferrer">{link.isSearch ? "Cari produk" : "Lihat produk"}</a>;
}

