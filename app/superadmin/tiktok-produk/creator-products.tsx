"use client";

import { useEffect, useRef, useState } from "react";
import { countShort, rupiah } from "@/app/userpanel/riset/format";
import { ProductButton } from "@/app/userpanel/riset/product-card";
import { isJunkListing } from "@/lib/research";
import { MARKET_CATEGORIES, MARKET_TOP } from "@/lib/riset-market";
import { DISCOVERY_KEYWORDS, KNOWN_CATEGORY_IDS } from "@/lib/tiktok-creator-categories";
import type { CreatorProduct } from "@/lib/tiktok-creator-products";

// Kept in this browser only, so the research page and its data are not touched.
const STORAGE = "pcApiProducts";
const PAUSE = 3_000;
const RETRY_WAITS = [20, 40, 60, 120, 180];

type Stored = { products: CreatorProduct[]; done: boolean; at: string };
type Saved = { ids: Record<string, string>; categories: Record<string, Stored> };
type Page = { products: CreatorProduct[]; ids: Record<string, string>; next: string };

const NAMES = Object.keys(MARKET_CATEGORIES);
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const amount = (value: string | null) => (value === null ? null : Number(value));

export function CreatorProducts() {
  const [saved, setSaved] = useState<Saved>({ ids: KNOWN_CATEGORY_IDS, categories: {} });
  const [category, setCategory] = useState(NAMES[0]);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const store = useRef(saved);
  const stopped = useRef(false);

  function keep(next: Saved) {
    store.current = next;
    setSaved(next);
    try {
      localStorage.setItem(STORAGE, JSON.stringify(next));
    } catch {
      setError("Penyimpanan browser penuh; hasil hanya bertahan selama halaman terbuka.");
    }
  }

  useEffect(() => {
    try {
      const old = JSON.parse(localStorage.getItem(STORAGE) ?? "null") as Saved | null;
      if (old?.categories) {
        store.current = { ids: { ...KNOWN_CATEGORY_IDS, ...old.ids }, categories: old.categories };
        setSaved(store.current);
      }
    } catch {
      // Unreadable leftovers are simply fetched again.
    }
    return () => {
      stopped.current = true;
    };
  }, []);

  async function call(params: Record<string, string>, label: string): Promise<Page> {
    for (let attempt = 0; ; attempt++) {
      if (stopped.current) throw new Error("Dihentikan.");
      setStatus(label);
      const response = await fetch(`/api/superadmin/tiktok-creator/products?${new URLSearchParams(params)}`);
      const body = await response.json().catch(() => null);
      if (response.ok && body) {
        await sleep(PAUSE);
        return body as Page;
      }
      if (response.status !== 429 || attempt >= RETRY_WAITS.length) throw new Error(body?.error ?? `HTTP ${response.status}`);
      for (let left = RETRY_WAITS[attempt]; left > 0 && !stopped.current; left--) {
        setStatus(`${label} TikTok membatasi permintaan, mencoba lagi dalam ${left} detik.`);
        await sleep(1000);
      }
    }
  }

  const remember = (ids: Record<string, string>) => keep({ ...store.current, ids: { ...store.current.ids, ...ids } });

  async function fetchCategory(name: string) {
    const title = MARKET_CATEGORIES[name];
    for (const keyword of DISCOVERY_KEYWORDS[name] ?? []) {
      if (store.current.ids[name]) break;
      remember((await call({ keyword }, `Mencari kategori ${title}...`)).ids);
    }
    const id = store.current.ids[name];
    if (!id) return false;
    const found = new Map<string, CreatorProduct>();
    let page = "";
    do {
      const data = await call({ category: id, ...(page ? { page } : {}) }, `${title}: ${found.size} produk...`);
      for (const product of data.products) if (!isJunkListing(product.title, amount(product.price))) found.set(product.id, product);
      page = found.size < MARKET_TOP ? data.next : "";
      const products = [...found.values()].sort((a, b) => (b.sold ?? 0) - (a.sold ?? 0)).slice(0, MARKET_TOP);
      keep({ ids: { ...store.current.ids, ...data.ids }, categories: { ...store.current.categories, [name]: { products, done: !page, at: new Date().toISOString() } } });
    } while (page);
    return true;
  }

  async function run(names: string[]) {
    stopped.current = false;
    setBusy(true);
    setError("");
    const missing: string[] = [];
    try {
      for (const name of names) {
        setCategory(name);
        if (!(await fetchCategory(name))) missing.push(MARKET_CATEGORIES[name]);
      }
      setStatus("Selesai.");
    } catch (reason) {
      setStatus("");
      setError((reason as Error).message);
    } finally {
      if (missing.length) setError(`ID kategori belum ketemu: ${missing.join(", ")}.`);
      setBusy(false);
    }
  }

  const current = saved.categories[category];
  const remaining = NAMES.filter((name) => !saved.categories[name]?.done);

  return (
    <div className="th" style={{ minHeight: 0, background: "transparent" }}>
      <div className="th-list">
        <p className="th-muted" style={{ marginTop: 24 }}>Sampai {MARKET_TOP} produk per kategori, urut dari total terjual. Hasil disimpan di browser ini saja, tidak masuk ke Riset Produk. Biarkan halaman terbuka selama mengambil.</p>
        <div className="th-toolbar">
          <button type="button" className="th-btn" disabled={busy || !remaining.length} onClick={() => run(remaining)}>{remaining.length === NAMES.length ? "Ambil semua kategori" : `Lanjutkan (${remaining.length} kategori)`}</button>
          <button type="button" className="th-btn-o" disabled={busy} onClick={() => run([category])}>{current ? "Ambil ulang kategori ini" : "Ambil kategori ini"}</button>
          {busy && <button type="button" className="th-btn-o" onClick={() => { stopped.current = true; }}>Berhenti</button>}
        </div>
        {status && <p className="th-count" role="status">{status}</p>}
        {error && <p className="th-note" role="alert">{error}</p>}
        <div className="th-cats" role="group" aria-label="Kategori">
          {NAMES.map((name) => (
            <button key={name} type="button" className={name === category ? "on" : saved.categories[name] ? "" : "empty"} aria-pressed={name === category} onClick={() => setCategory(name)}>
              {MARKET_CATEGORIES[name]} <span>{saved.categories[name]?.products.length ?? 0}</span>
            </button>
          ))}
        </div>
        <p className="th-count">{current ? `${current.products.length} produk, diambil ${new Date(current.at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}` : "Belum diambil."}</p>
        <div className="th-grid">
          {current?.products.map((product, index) => (
            <article key={product.id} className="th-pcard">
              <div className="th-pimg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {product.image ? <img src={product.image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="th-noimg">Tanpa gambar</span>}
                <b className="th-badge-l">#{index + 1}</b>
              </div>
              <div className="th-pbody">
                <h3 title={product.title}>{product.title}</h3>
                {product.shop && <p className="th-pcat">{product.shop}</p>}
                <p className="th-price"><strong>{rupiah(amount(product.price))}</strong></p>
                <dl className="th-stats">
                  <div><dt>Total terjual</dt><dd>{countShort(product.sold)}</dd></div>
                  <div><dt>Komisi</dt><dd>{product.commission === null ? "–" : `${product.commission.toLocaleString("id-ID")}%`}</dd></div>
                  <div><dt>Komisi per jual</dt><dd>{rupiah(product.earning)}</dd></div>
                </dl>
                <div className="th-pactions">
                  {product.link ? <ProductButton url={product.link} title={product.title} /> : <span className="th-btn is-off">Lihat produk</span>}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
