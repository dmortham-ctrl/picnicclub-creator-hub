"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { parseImport } from "@/lib/research";
import { useResearch } from "./research-context";

export function ImportPanel({ onDone }: { onDone?: () => void }) {
  const { userId, campaigns, reload, setFlash } = useResearch();
  const [text, setText] = useState("");
  const [rate, setRate] = useState("16500");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function readFile(file: File | undefined) {
    if (file) setText(await file.text());
  }

  async function run() {
    if (!supabase || !userId) return;
    const usdToIdr = Number(rate.replace(/[^\d.]/g, ""));
    if (!usdToIdr || usdToIdr < 1000) return setNote("Isi kurs USD ke Rupiah dengan angka yang masuk akal, misalnya 16500.");
    const parsed = parseImport(text, { usdToIdr, campaigns });
    if (parsed.error) return setNote(parsed.error);
    setBusy(true);
    setNote(`Menyimpan ${parsed.rows.length} produk...`);
    let saved = 0;
    for (let i = 0; i < parsed.rows.length; i += 200) {
      const chunk = parsed.rows.slice(i, i + 200);
      const { error } = await supabase.from("research_products").upsert(chunk, { onConflict: "platform,external_id" });
      if (error) {
        setBusy(false);
        return setNote(`Gagal menyimpan: ${error.message}`);
      }
      saved += chunk.length;
    }
    await supabase.rpc("research_refresh_competition");
    await supabase.from("research_imports").insert({
      created_by: userId,
      source: parsed.rows[0]?.source ?? "manual",
      platform: parsed.platform ?? "unknown",
      period: parsed.rows[0]?.period ?? null,
      rows_in: parsed.total,
      rows_saved: saved,
      note: parsed.skipped ? `${parsed.skipped} baris dilewati` : null,
    });
    setBusy(false);
    setText("");
    setNote("");
    setFlash(`${saved} produk tersimpan${parsed.skipped ? `, ${parsed.skipped} baris dilewati` : ""}.`);
    await reload();
    onDone?.();
  }

  return (
    <section className="th-card th-import">
      <h3>Impor hasil scraper</h3>
      <p className="th-muted">Di Apify, buka hasil run (Output), unduh dataset sebagai <strong>JSON</strong>, lalu pilih file-nya di sini atau tempel isinya. Cocok untuk scraper TikTok Shop Top Products dan Shopee Scraper.</p>
      <div className="th-import-row">
        <label>Kurs USD ke Rupiah<input value={rate} onChange={(event) => setRate(event.target.value)} inputMode="numeric" /></label>
        <label>File JSON<input type="file" accept=".json,application/json" onChange={(event) => readFile(event.target.files?.[0])} /></label>
      </div>
      <textarea value={text} onChange={(event) => setText(event.target.value)} placeholder="Atau tempel isi JSON di sini" rows={5} aria-label="Isi JSON dataset" />
      {note && <p className="th-note" role="status">{note}</p>}
      <div className="th-import-actions">
        <small>Omzet TikTok Shop dari Apify dalam dolar, jadi dikonversi dengan kurs di atas. Produk yang sama diperbarui, bukan digandakan.</small>
        <button type="button" className="th-btn" disabled={busy || !text.trim()} onClick={run}>{busy ? "Menyimpan..." : "Impor"}</button>
      </div>
    </section>
  );
}
