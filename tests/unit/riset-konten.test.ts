import { describe, expect, it } from "vitest";
import { buildPrompt, contentsToCsv, outputSchema, type ContentRow } from "@/lib/riset-konten";

const output = {
  audience: "Pekerja yang butuh tas ringan untuk harian.",
  selling_points: ["Ringan", "Banyak kantong"],
  hooks: ["Tas kamu kebanyakan isi?", "Lihat kantongnya dulu deh", "Buat yang suka praktis"],
  scenes: [1, 2, 3].map((n) => ({ seconds: `${n}`, visual: "Tunjukkan tas", voiceover: "Ini tasnya", on_screen: "", ai_prompt: "Vertical shot of a sling bag" })),
  caption: "Praktis buat harian, cek keranjang kuning ya",
  hashtags: ["#tas", "#ootd", "#praktis"],
};

const row: ContentRow = {
  id: "1", product_id: null, product_title: "=HYPERLINK tas", product_url: null, image_url: null, persona_name: null,
  platform: "tiktok", angle: "unboxing", duration_sec: 30, output, status: "tayang", scheduled_at: null,
  post_url: null, views: 120, likes: null, orders: 0, notes: "hook 1, paling kuat", created_at: "2026-12-07T00:00:00Z",
};

describe("content studio", () => {
  it("accepts a clean package and rejects scarcity talk", () => {
    expect(outputSchema.safeParse(output).success).toBe(true);
    expect(outputSchema.safeParse({ ...output, caption: "Buruan sebelum stok habis" }).success).toBe(false);
  });

  it("puts the persona and notes into the prompt", () => {
    const prompt = buildPrompt({ title: "Tas", category: null, platform: "tiktok", angle: "unboxing", durationSec: 30, notes: "", persona: { id: "p", name: "Rani", greeting: "Bunda", pronoun: "aku", style: "hangat" } });
    expect(prompt).toContain("Rani");
    expect(prompt).toContain("Bunda");
    expect(prompt).toContain("Catatan creator: tidak ada");
    expect(prompt).toContain("Unboxing");
  });

  it("exports CSV with formulas defused and commas quoted", () => {
    const csv = contentsToCsv([row]);
    expect(csv).toContain("'=HYPERLINK tas");
    expect(csv).toContain('"hook 1, paling kuat"');
    expect(csv.split("\n")[0]).toContain("Jadwal tayang,Status,Produk");
  });
});
