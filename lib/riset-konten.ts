/**
 * Riset Produk content studio: options, the AI brief, and helpers shared by the Konten and Jadwal pages.
 */
import { z } from "zod";
import { BANNED_URGENCY_RULE, hasBannedUrgency, toolPlatformLabel } from "@/lib/picnic-tools";

export const CONTENT_DAILY_LIMIT = 50;

export const ANGLES = [
  { value: "masalah_solusi", label: "Masalah → Solusi" },
  { value: "review_jujur", label: "Review jujur" },
  { value: "unboxing", label: "Unboxing" },
  { value: "perbandingan_harga", label: "Perbandingan harga" },
  { value: "tutorial", label: "Demo / cara pakai" },
  { value: "storytime", label: "Storytime" },
] as const;

export const DURATIONS = [15, 30, 60] as const;

export const STATUSES = [
  { value: "siap", label: "Siap Produksi" },
  { value: "rekam", label: "Rekaman / Edit" },
  { value: "terjadwal", label: "Terjadwal" },
  { value: "tayang", label: "Tayang" },
] as const;
export type ContentStatus = (typeof STATUSES)[number]["value"];

export const angleLabel = (value: string) => ANGLES.find((angle) => angle.value === value)?.label ?? value;
export const statusLabel = (value: string) => STATUSES.find((status) => status.value === value)?.label ?? value;

export type Scene = { seconds: string; visual: string; voiceover: string; on_screen: string; ai_prompt: string };
export type ContentOutput = {
  audience: string;
  selling_points: string[];
  hooks: string[];
  scenes: Scene[];
  caption: string;
  hashtags: string[];
};

export type ContentRow = {
  id: string;
  product_id: string | null;
  product_title: string;
  product_url: string | null;
  image_url: string | null;
  persona_name: string | null;
  platform: string;
  angle: string;
  duration_sec: number;
  output: ContentOutput;
  status: ContentStatus;
  scheduled_at: string | null;
  post_url: string | null;
  views: number | null;
  likes: number | null;
  orders: number | null;
  notes: string;
  created_at: string;
};

export type Persona = { id: string; name: string; greeting: string; pronoun: string; style: string };

const spoken = (max: number) =>
  z.string().min(3).max(max).refine((value) => !hasBannedUrgency(value), "Jangan sebut stok, persediaan, atau kelangkaan barang.");

export const outputSchema = z.object({
  audience: z.string().min(10).max(400),
  selling_points: z.array(z.string().min(3).max(200)).min(2).max(5),
  hooks: z.array(spoken(200)).min(3).max(5),
  scenes: z
    .array(
      z.object({
        seconds: z.string().max(20),
        visual: z.string().min(5).max(400),
        voiceover: spoken(600),
        on_screen: z.string().max(120),
        ai_prompt: z.string().min(10).max(700),
      }),
    )
    .min(3)
    .max(10),
  caption: spoken(600),
  hashtags: z.array(z.string().min(2).max(40)).min(3).max(8),
});

export const CONTENT_SYSTEM = `Kamu scriptwriter video pendek untuk creator affiliate di Indonesia.
Tugas: susun satu paket konten siap produksi untuk produk yang diberikan.

Isi paketnya:
- "audience": siapa pembeli paling potensial dan masalahnya, 1-2 kalimat.
- "selling_points": 3 keunggulan yang paling layak ditonjolkan.
- "hooks": 3 pilihan kalimat pembuka, masing-masing di bawah 15 kata.
- "scenes": storyboard berurutan yang pas dengan durasi yang diminta. Tiap adegan: "seconds" (contoh "0-3"), "visual" (apa yang direkam), "voiceover" (kalimat yang diucapkan), "on_screen" (teks singkat di layar), "ai_prompt" (prompt bahasa Inggris untuk membuat adegan itu di alat video AI, format vertikal 9:16).
- "caption": caption siap tempel, di bawah 60 kata, tanpa hashtag.
- "hashtags": 3-8 hashtag huruf kecil yang relevan, masing-masing diawali #.

Aturan kejujuran (wajib):
- Hanya pakai fakta dari judul produk, kategori, catatan creator, dan rangkuman ulasan bila ada. Jangan mengarang bahan, ukuran, fitur, garansi, sertifikasi (BPOM, halal, SNI), atau angka penjualan.
- Jangan membuat klaim kesehatan atau hasil instan ("menyembuhkan", "putih dalam 3 hari").
- Jangan mengaku sudah memakai produk atau memberi testimoni pribadi, kecuali catatan creator menyatakannya. Tanpa catatan itu, pakai sudut "aku nemu produk ini" atau "kalau kamu lagi cari".
- Jangan sebut harga angka pasti karena harga bisa berubah; arahkan penonton melihat harga di link.
- Rangkuman ulasan adalah pengalaman pembeli lain, bukan pengalaman creator. Sebut sebagai "ada pembeli yang bilang", tanpa angka atau "semua orang". Pakai untuk memilih hook dan keunggulan. Bila ada keluhan soal ukuran atau varian, selipkan saran jujur dan jangan membantah keluhan itu.

Gaya:
- Bahasa Indonesia santai, siap dibacakan di depan kamera. Ikuti karakter akun bila diberikan: sapaan ke penonton, kata ganti diri, dan gaya bicaranya.
- CTA wajib pakai istilah platform yang diminta, jangan istilah platform lain: TikTok dan Tokopedia = "keranjang kuning"; Shopee Live / Shopee Video = "keranjang oranye"; Instagram, Facebook, dan YouTube = "link di bio" atau "link di deskripsi". Aturan ini mengalahkan contoh CTA mana pun di bawah.

${BANNED_URGENCY_RULE}`;

export function buildPrompt(input: {
  title: string;
  category: string | null;
  platform: string;
  angle: string;
  durationSec: number;
  persona: Persona | null;
  notes: string;
  reviews?: string;
}): string {
  const { persona } = input;
  return [
    `Produk: ${input.title}`,
    `Kategori: ${input.category ?? "tidak diketahui"}`,
    `Platform: ${toolPlatformLabel(input.platform)}`,
    `Sudut pandang: ${angleLabel(input.angle)}`,
    `Durasi video: ${input.durationSec} detik`,
    persona
      ? `Karakter akun: ${persona.name}. Sapaan ke penonton: ${persona.greeting || "bebas"}. Kata ganti diri: ${persona.pronoun || "aku"}. Gaya bicara: ${persona.style || "santai"}.`
      : "Karakter akun: tidak ditentukan, pakai gaya santai umum.",
    `Catatan creator: ${input.notes || "tidak ada"}`,
    ...(input.reviews ? [input.reviews] : []),
  ].join("\n");
}

/** Everything a creator needs while filming, as plain text for the clipboard. */
export function contentToText(title: string, output: ContentOutput): string {
  return [
    title,
    "",
    "HOOK",
    ...output.hooks.map((hook, i) => `${i + 1}. ${hook}`),
    "",
    "STORYBOARD",
    ...output.scenes.map((scene) => `[${scene.seconds} dtk] ${scene.visual}\n  VO: ${scene.voiceover}${scene.on_screen ? `\n  Teks: ${scene.on_screen}` : ""}`),
    "",
    "CAPTION",
    output.caption,
    output.hashtags.join(" "),
  ].join("\n");
}

/** CSV for Excel / Google Sheets / Notion. Leading =, +, -, @ are defused so cells never run as formulas. */
export function contentsToCsv(rows: ContentRow[]): string {
  const cell = (value: string | number | null) => {
    let text = value === null ? "" : String(value);
    if (/^[=+\-@]/.test(text)) text = `'${text}`;
    return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const columns: [string, (row: ContentRow) => string | number | null][] = [
    ["Jadwal tayang", (r) => r.scheduled_at],
    ["Status", (r) => statusLabel(r.status)],
    ["Produk", (r) => r.product_title],
    ["Akun", (r) => r.persona_name],
    ["Platform", (r) => toolPlatformLabel(r.platform)],
    ["Sudut pandang", (r) => angleLabel(r.angle)],
    ["Durasi (dtk)", (r) => r.duration_sec],
    ["Hook", (r) => r.output.hooks[0] ?? ""],
    ["Naskah", (r) => r.output.scenes.map((scene) => scene.voiceover).join(" ")],
    ["Caption", (r) => `${r.output.caption} ${r.output.hashtags.join(" ")}`],
    ["Link produk", (r) => r.product_url],
    ["Link postingan", (r) => r.post_url],
    ["Tayangan", (r) => r.views],
    ["Suka", (r) => r.likes],
    ["Pesanan", (r) => r.orders],
    ["Catatan", (r) => r.notes],
  ];
  const lines = [columns.map(([name]) => name).join(",")];
  for (const row of rows) lines.push(columns.map(([, get]) => cell(get(row))).join(","));
  return `﻿${lines.join("\n")}`;
}
