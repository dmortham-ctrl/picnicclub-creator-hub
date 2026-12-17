import { productLink } from "@/lib/product-link";
import { isRoundedTotal, type Platform } from "@/lib/research";
import type { Product } from "./research-context";

const idr = new Intl.NumberFormat("id-ID");

export const rupiah = (n: number | null) => (n === null ? "–" : `Rp${idr.format(Math.round(n))}`);

export function rupiahShort(n: number | null): string {
  if (n === null) return "–";
  if (n >= 1e9) return `Rp${(n / 1e9).toFixed(1).replace(".", ",")} M`;
  if (n >= 1e6) return `Rp${(n / 1e6).toFixed(1).replace(".", ",")} jt`;
  if (n >= 1e3) return `Rp${Math.round(n / 1e3)} rb`;
  return `Rp${Math.round(n)}`;
}

/** 250 -> "250", 1250 -> "1,3 rb", 2_400_000 -> "2,4 jt" */
export function countShort(n: number | null): string {
  if (n === null) return "–";
  if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace(".", ",")} jt`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1).replace(".", ",").replace(",0", "")} rb`;
  return idr.format(Math.round(n));
}

/**
 * Sales figures for display. Sources with a monthly window give sold/revenue per month; sources that only
 * report a lifetime total (e.g. TikTok Shop search) fall back to "total" figures, labelled as such.
 */
export function salesOf(p: Product): { sold: number | null; revenue: number | null; monthly: boolean; text: string } {
  if (p.sold_month_est !== null) return { sold: p.sold_month_est, revenue: p.revenue_month_est_idr, monthly: true, text: `+${countShort(p.sold_month_est)}` };
  const revenue = p.price_idr !== null && p.sold_period !== null ? p.price_idr * p.sold_period : null;
  // Shopee (and older TikTok rows from 50 up) only report a lower-bound step ("50rb+"), so mark it with a plus.
  const stepped = p.platform === "shopee" || isRoundedTotal(p.source, p.sold_period);
  const text = p.sold_period === null ? "–" : `${countShort(p.sold_period)}${stepped ? "+" : ""}`;
  return { sold: p.sold_period, revenue, monthly: false, text };
}

export const platformName = (platform: Platform | string) => (platform === "shopee" ? "Shopee" : platform === "tiktok" ? "TikTok Shop" : platform);

export const leafCategory = (category: string | null) => (category ? category.split("›").pop()?.trim() || category : null);

export function timeAgo(iso: string, now = new Date()): string {
  const minutes = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return "baru saja";
  if (minutes < 60) return `${minutes} menit lalu`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  return `${Math.round(hours / 24)} hari lalu`;
}

const CSV_COLUMNS: [string, (p: Product) => string | number | null][] = [
  ["Platform", (p) => platformName(p.platform)],
  ["Judul", (p) => p.title],
  ["Kategori", (p) => p.category],
  ["Toko", (p) => p.shop_name],
  ["Harga (Rp)", (p) => p.price_idr],
  ["Harga asli (Rp)", (p) => p.original_price_idr],
  ["Terjual (per bulan bila ada, selain itu total)", (p) => salesOf(p).sold],
  ["Jenis angka terjual", (p) => (salesOf(p).monthly ? "per bulan" : "total")],
  ["Omzet (estimasi, Rp)", (p) => salesOf(p).revenue],
  ["Pertumbuhan (%)", (p) => p.growth_percent],
  ["Rating", (p) => p.rating],
  ["Skor potensi", (p) => p.breakout_score],
  ["Baru Meledak", (p) => (p.is_breakout ? "ya" : "")],
  ["Siap Affiliate", (p) => (p.is_sweet_spot ? "ya" : "")],
  ["Pesaing Sepi", (p) => (p.is_low_competition ? "ya" : "")],
  ["Waspada", (p) => p.risk_reason ?? ""],
  ["Link produk", (p) => (p.product_url ? productLink(p.product_url, p.title).href : null)],
];

/** CSV with a BOM so Excel opens the accents correctly. */
export function productsToCsv(products: Product[]): string {
  const cell = (value: string | number | null) => {
    const text = value === null || value === undefined ? "" : String(value);
    return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const rows = [CSV_COLUMNS.map(([name]) => name).join(",")];
  for (const product of products) rows.push(CSV_COLUMNS.map(([, get]) => cell(get(product))).join(","));
  return `﻿${rows.join("\n")}`;
}

export function downloadCsv(filename: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export const CAMPAIGN_ICON: Record<string, string> = {
  mega_sale: "🛍️",
  natal_tahun_baru: "🎄",
  musim_hujan: "☔",
  ramadan_lebaran: "🌙",
  back_to_school: "🎒",
};
