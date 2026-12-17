"use client";

import { useState } from "react";
import { contentToText, type ContentRow } from "@/lib/riset-konten";
import { productLink } from "@/lib/product-link";

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="th-btn-o th-small"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }}
    >
      {done ? "Tersalin ✓" : label}
    </button>
  );
}

/** Delete in two clicks, without a browser dialog. */
export function DeleteButton({ onConfirm }: { onConfirm: () => void }) {
  const [armed, setArmed] = useState(false);
  return (
    <button type="button" className={`th-btn-o th-small th-danger${armed ? " on" : ""}`} onClick={() => (armed ? onConfirm() : setArmed(true))} onBlur={() => setArmed(false)}>
      {armed ? "Yakin hapus?" : "Hapus"}
    </button>
  );
}

export function ContentView({ row }: { row: ContentRow }) {
  const { output } = row;
  const caption = `${output.caption}\n${output.hashtags.join(" ")}`;
  return (
    <div className="th-content">
      <div className="th-content-actions">
        <CopyButton label="Salin semua naskah" text={contentToText(row.product_title, output)} />
        <CopyButton label="Salin caption" text={caption} />
        {row.product_url && <CopyButton label="Salin link produk" text={productLink(row.product_url, row.product_title).href} />}
      </div>

      <h4 className="th-h3">Target pembeli</h4>
      <p>{output.audience}</p>
      <ul>{output.selling_points.map((point) => <li key={point}>{point}</li>)}</ul>

      <h4 className="th-h3">Pilihan hook</h4>
      <ol>{output.hooks.map((hook) => <li key={hook}>{hook}</li>)}</ol>

      <h4 className="th-h3">Storyboard</h4>
      <div className="th-tablewrap">
        <table className="th-table">
          <thead><tr><th>Detik</th><th>Yang direkam</th><th>Yang diucapkan</th><th>Teks di layar</th></tr></thead>
          <tbody>
            {output.scenes.map((scene, i) => (
              <tr key={i}>
                <td className="n">{scene.seconds}</td>
                <td>{scene.visual}</td>
                <td>{scene.voiceover}</td>
                <td>{scene.on_screen || "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h4 className="th-h3">Caption dan hashtag</h4>
      <p className="th-pre">{caption}</p>

      <details>
        <summary>Prompt video AI (bahasa Inggris, per adegan)</summary>
        <ol>{output.scenes.map((scene, i) => <li key={i}>{scene.ai_prompt}</li>)}</ol>
        <CopyButton label="Salin semua prompt" text={output.scenes.map((scene, i) => `Scene ${i + 1}: ${scene.ai_prompt}`).join("\n\n")} />
      </details>
      <p className="th-muted">Naskah dibuat AI. Baca dulu sebelum direkam dan pastikan semua klaim sesuai produk aslinya.</p>
    </div>
  );
}
