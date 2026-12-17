"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { TOOL_PLATFORMS, toolPlatformLabel } from "@/lib/picnic-tools";
import { MCN_PLATFORMS } from "@/lib/riset-mcn";
import { ANGLES, DURATIONS, angleLabel, statusLabel, type Persona } from "@/lib/riset-konten";
import { PRODUCT_COLUMNS, useResearch, type Product } from "../research-context";
import { useContents } from "../content-store";
import { ContentView, DeleteButton } from "../content-view";
import { ReviewInsight } from "../review-insight";
import { leafCategory, platformName, rupiah, timeAgo } from "../format";

const EMPTY_PERSONA = { name: "", greeting: "", pronoun: "", style: "" };

function Thumb({ src }: { src: string | null }) {
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" width={48} height={48} loading="lazy" referrerPolicy="no-referrer" /> : <span className="th-noimg-s" />;
}

const SOURCES = MCN_PLATFORMS.map((platform) => platform.source);

function ProductPicker({ picked, onPick }: { picked: Product | undefined; onPick: (id: string) => void }) {
  const { watch } = useResearch();
  const [search, setSearch] = useState("");
  const [options, setOptions] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Saved products first, then the best sellers; typing searches the titles.
  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let alive = true;
    const best = () => client.from("research_products").select(PRODUCT_COLUMNS).in("source", SOURCES).order("revenue_month_est_idr", { ascending: false, nullsFirst: false }).limit(8);
    const timer = setTimeout(async () => {
      const term = search.trim().replace(/[%_\\]/g, "\\$&");
      const [saved, rest] = await Promise.all([
        !term && watch.size ? client.from("research_products").select(PRODUCT_COLUMNS).in("id", [...watch].slice(0, 8)) : null,
        term ? best().ilike("title", `%${term}%`) : best(),
      ]);
      if (!alive) return;
      const first = (saved?.data ?? []) as unknown as Product[];
      const others = ((rest.data ?? []) as unknown as Product[]).filter((product) => !first.some((item) => item.id === product.id));
      setOptions([...first, ...others].slice(0, 8));
      setLoading(false);
    }, 300);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [search, watch]);

  if (picked) {
    return (
      <div className="th-picked">
        <Thumb src={picked.image_url} />
        <span>
          <strong>{picked.title}</strong>
          <small>{platformName(picked.platform)} · {leafCategory(picked.category) ?? "–"} · {rupiah(picked.price_idr)}</small>
        </span>
        <button type="button" className="th-btn-o th-small" onClick={() => onPick("")}>Ganti produk</button>
      </div>
    );
  }
  return (
    <>
      <input className="th-input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama produk..." aria-label="Cari produk untuk konten" />
      <p className="th-muted">{search ? "Hasil pencarian" : "Produk tersimpan dan terlaris"}</p>
      <div className="th-picklist">
        {options.map((product) => (
          <button key={product.id} type="button" onClick={() => onPick(product.id)}>
            <Thumb src={product.image_url} />
            <span>
              <strong>{product.title}</strong>
              <small>{platformName(product.platform)} · {rupiah(product.price_idr)}{watch.has(product.id) ? " · Tersimpan" : ""}</small>
            </span>
          </button>
        ))}
        {!loading && options.length === 0 && <p className="th-muted">Tidak ada produk yang cocok.</p>}
      </div>
    </>
  );
}

function usePersonas() {
  const { userId, setFlash } = useResearch();
  const [personas, setPersonas] = useState<Persona[]>([]);
  const reload = useCallback(async () => {
    if (!supabase || !userId) return;
    const { data, error } = await supabase.from("research_personas").select("id,name,greeting,pronoun,style").order("created_at");
    if (error) setFlash(error.message);
    setPersonas((data as Persona[]) ?? []);
  }, [userId, setFlash]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { personas, reload };
}

function Personas({ selected, onSelect }: { selected: string; onSelect: (id: string) => void }) {
  const { setFlash } = useResearch();
  const { personas, reload } = usePersonas();
  const [form, setForm] = useState<(typeof EMPTY_PERSONA & { id?: string }) | null>(null);
  const current = personas.find((persona) => persona.id === selected);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!supabase || !form) return;
    const { id, ...values } = form;
    if (values.name.trim().length < 2) return setFlash("Nama akun minimal 2 huruf.");
    const query = id ? supabase.from("research_personas").update(values).eq("id", id) : supabase.from("research_personas").insert(values);
    const { data, error } = await query.select("id").single();
    if (error) return setFlash(error.message);
    await reload();
    onSelect(data.id as string);
    setForm(null);
  }

  async function remove(id: string) {
    if (!supabase) return;
    const { error } = await supabase.from("research_personas").delete().eq("id", id);
    if (error) return setFlash(error.message);
    onSelect("");
    setForm(null);
    await reload();
  }

  const field = (key: keyof typeof EMPTY_PERSONA, label: string, placeholder: string, max: number) => (
    <label>
      {label}
      <input className="th-input" value={form?.[key] ?? ""} maxLength={max} placeholder={placeholder} onChange={(event) => setForm((value) => value && { ...value, [key]: event.target.value })} />
    </label>
  );

  return (
    <>
      <div className="th-chips" role="group" aria-label="Karakter akun">
        <button type="button" className={selected === "" ? "on" : ""} aria-pressed={selected === ""} onClick={() => onSelect("")}>Tanpa karakter</button>
        {personas.map((persona) => (
          <button key={persona.id} type="button" className={selected === persona.id ? "on" : ""} aria-pressed={selected === persona.id} onClick={() => onSelect(persona.id)}>{persona.name}</button>
        ))}
        <button type="button" onClick={() => setForm({ ...EMPTY_PERSONA })}>+ Karakter baru</button>
        {current && <button type="button" onClick={() => setForm({ ...current })}>✎ Ubah {current.name}</button>}
      </div>
      {form && (
        <form className="th-form" onSubmit={save}>
          {field("name", "Nama akun / kreator", "Contoh: Dapur Rani", 60)}
          {field("greeting", "Sapaan ke penonton", "Bunda, guys, bestie", 40)}
          {field("pronoun", "Kata ganti diri", "aku, gue, saya", 20)}
          {field("style", "Gaya bicara", "santai, hangat, seperti cerita ke teman", 300)}
          <div className="th-form-actions">
            <button type="submit" className="th-btn th-small">Simpan karakter</button>
            <button type="button" className="th-btn-o th-small" onClick={() => setForm(null)}>Batal</button>
            {form.id && <DeleteButton onConfirm={() => remove(form.id as string)} />}
          </div>
        </form>
      )}
    </>
  );
}

function Studio() {
  const params = useSearchParams();
  const { setFlash } = useResearch();
  const { contents, loadingContents, reload, remove } = useContents();
  const [productId, setProductId] = useState(params.get("produk") ?? "");
  const [personaId, setPersonaId] = useState("");
  const [platform, setPlatform] = useState("");
  const [angle, setAngle] = useState<string>(ANGLES[0].value);
  const [duration, setDuration] = useState<number>(30);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState("");
  const resultRef = useRef<HTMLElement>(null);

  const [picked, setPicked] = useState<Product>();
  useEffect(() => {
    setPicked(undefined);
    if (!supabase || !productId) return;
    let alive = true;
    supabase
      .from("research_products")
      .select(PRODUCT_COLUMNS)
      .eq("id", productId)
      .maybeSingle()
      .then(({ data }) => alive && setPicked((data as unknown as Product) ?? undefined));
    return () => {
      alive = false;
    };
  }, [productId]);
  const chosenPlatform = platform || (picked?.platform === "shopee" ? "shopee_live" : "tiktok");
  const open = contents.find((row) => row.id === openId);

  useEffect(() => {
    if (open) resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [open]);

  async function generate() {
    if (!picked) return setFlash("Pilih produk dulu.");
    setBusy(true);
    try {
      const response = await fetch("/api/riset/konten", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: picked.id, persona_id: personaId || null, platform: chosenPlatform, angle, duration_sec: duration, notes }),
      });
      const body = (await response.json().catch(() => null)) as { id?: string; error?: string } | null;
      if (!response.ok || !body?.id) throw new Error(body?.error ?? "Gagal membuat konten. Coba lagi.");
      await reload();
      setOpenId(body.id);
    } catch (error) {
      setFlash(error instanceof Error ? error.message : "Gagal membuat konten. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="th-head">
        <h1>Konten</h1>
        <p>Pilih produk dan karakter akun, lalu AI menyusun hook, storyboard, caption, dan hashtag. Hasilnya otomatis masuk ke antrean di Jadwal.</p>
      </div>

      <section className="th-card th-studio">
        <h3>1. Produk</h3>
        <ProductPicker picked={picked} onPick={setProductId} />
        {picked && <ReviewInsight key={picked.id} product={picked} />}

        <h3>2. Karakter akun</h3>
        <Personas selected={personaId} onSelect={setPersonaId} />

        <h3>3. Format video</h3>
        <div className="th-form">
          <label>
            Platform
            <select value={chosenPlatform} onChange={(event) => setPlatform(event.target.value)}>
              {TOOL_PLATFORMS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
          <label>
            Sudut pandang
            <select value={angle} onChange={(event) => setAngle(event.target.value)}>
              {ANGLES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
          <label>
            Durasi
            <select value={duration} onChange={(event) => setDuration(Number(event.target.value))}>
              {DURATIONS.map((value) => <option key={value} value={value}>{value} detik</option>)}
            </select>
          </label>
          <label className="th-wide">
            Catatan tambahan (opsional)
            <textarea className="th-input" rows={3} maxLength={600} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Contoh: aku sudah pakai 2 minggu, bahannya adem. Tanpa catatan ini AI tidak akan mengaku pernah memakai." />
          </label>
        </div>
        <button type="button" className="th-btn" disabled={busy || !picked} onClick={generate}>{busy ? "AI sedang menulis..." : "✨ Buat konten"}</button>
      </section>

      {open && (
        <section className="th-card" ref={resultRef}>
          <p className="th-eyebrow">{angleLabel(open.angle)} · {open.duration_sec} detik · {toolPlatformLabel(open.platform)}</p>
          <h3>{open.product_title}</h3>
          <ContentView row={open} />
          <Link href="/userpanel/riset/jadwal" className="th-link">Atur jadwal tayang →</Link>
        </section>
      )}

      <section className="th-card">
        <h3>Riwayat konten</h3>
        {!loadingContents && contents.length === 0 && <p className="th-muted">Belum ada konten.</p>}
        <ul className="th-log">
          {contents.slice(0, 20).map((row) => (
            <li key={row.id}>
              <button type="button" className="th-linkrow" onClick={() => setOpenId(row.id)}>
                <b>{row.product_title}</b>
                <small>{angleLabel(row.angle)}{row.persona_name ? ` · ${row.persona_name}` : ""} · {statusLabel(row.status)} · {timeAgo(row.created_at)}</small>
              </button>
              <DeleteButton onConfirm={() => remove(row.id)} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export default function KontenPage() {
  return (
    <Suspense fallback={<p className="th-state">Memuat...</p>}>
      <Studio />
    </Suspense>
  );
}
