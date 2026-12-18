"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Profile } from "@/lib/types";
import { CmsSidebar } from "./sidebar";
import { AnalyticsPanel } from "./analytics-panel";
import { RisetAccessPanel } from "./riset-access-panel";
import { BrandLogo } from "@/app/components/brand-logo";

const contentKeys = [
  ["hero_title", "Hero title"],
  ["hero_description", "Hero description"],
  ["marquee_text", "Marquee text"],
  ["about_title", "About title"],
  ["brands_title", "Brands title"],
  ["faq_intro", "FAQ intro"],
  ["founder_usernames", "Founder usernames (pisahkan dengan koma, sesuai urutan)"],
];

// One tab per menu; the address keeps the open tab (?tab=analytics) so a link or a reload lands on the same one.
const TABS = [
  ["homepage", "Homepage"],
  ["creators", "Creators"],
  ["analytics", "Analytics"],
  ["riset", "Akses Riset"],
  ["brands", "Brands"],
  ["faq", "FAQ"],
  ["media", "Media"],
  ["settings", "Settings"],
] as const;
type TabKey = (typeof TABS)[number][0];

const CREATORS_PER_PAGE = 20;
const STATUSES = ["draft", "published", "suspended"] as const;

export default function SuperAdminPage() {
  return (
    <Suspense fallback={null}>
      <SuperAdmin />
    </Suspense>
  );
}

function SuperAdmin() {
  const router = useRouter();
  const asked = useSearchParams().get("tab");
  const tab: TabKey = TABS.find(([key]) => key === asked)?.[0] ?? "homepage";

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [content, setContent] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<Profile | null>(null);
  const [message, setMessage] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    client.auth.getUser().then(async ({ data }) => {
      if (!data.user) return setMessage("Silakan login sebagai admin terlebih dahulu.");
      const { data: isAdmin } = await client.rpc("is_admin");
      if (isAdmin !== true) return setMessage("Akses superadmin hanya tersedia untuk admin.");
      setAuthorized(true);
      const [{ data: profileRows }, { data: contentRows }] = await Promise.all([
        client.from("profiles").select("*").order("featured_order"),
        client.from("site_content").select("key,value"),
      ]);
      setProfiles((profileRows as Profile[]) ?? []);
      setContent(Object.fromEntries((contentRows ?? []).map((item) => [item.key, item.value])));
    });
  }, []);

  const shownProfiles = useMemo(() => {
    const term = search.trim().toLowerCase();
    return profiles.filter(
      (profile) =>
        (!status || profile.status === status) &&
        (!term || `${profile.display_name} ${profile.username} ${profile.category}`.toLowerCase().includes(term)),
    );
  }, [profiles, search, status]);
  const totalPages = Math.max(1, Math.ceil(shownProfiles.length / CREATORS_PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const pageProfiles = shownProfiles.slice(safePage * CREATORS_PER_PAGE, (safePage + 1) * CREATORS_PER_PAGE);

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    if (!supabase || !selected) return;
    const { error } = await supabase.from("profiles").update(selected).eq("id", selected.id);
    setMessage(error?.message ?? "Profile berhasil diperbarui.");
    if (!error) setProfiles(profiles.map((profile) => (profile.id === selected.id ? selected : profile)));
  }

  async function saveContent(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    const rows = Object.entries(content).map(([key, value]) => ({ key, value, updated_at: new Date().toISOString() }));
    const { error } = await supabase.from("site_content").upsert(rows, { onConflict: "key" });
    setMessage(error?.message ?? "Konten homepage berhasil diperbarui.");
  }

  if (!authorized) {
    return (
      <main className="admin-wrap">
        <div className="admin-topbar"><BrandLogo href={null} /></div>
        <div className="admin-card">
          <h2>Superadmin CMS</h2>
          <p className="hero-copy">{message || "Memeriksa akses..."}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-wrap cms-shell">
      <CmsSidebar />
      <div className="cms-main">
        <div id="dashboard" className="cms-header admin-topbar">
          <BrandLogo href="/" />
          <Link href="/" className="button-outline">View website ↗</Link>
        </div>

        <div className="cms-tabs" role="tablist" aria-label="Menu superadmin">
          {TABS.map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => router.replace(`/superadmin?tab=${key}`, { scroll: false })}>
              {label}
            </button>
          ))}
        </div>

        {message && <p className="cms-message">{message}</p>}

        {tab === "homepage" && (
          <section className="admin-card">
            <div className="eyebrow">Homepage copy</div>
            <h2>Edit content.</h2>
            <form className="admin-form" onSubmit={saveContent}>
              {contentKeys.map(([key, label]) => (
                <label key={key}>
                  {label}
                  {key.includes("description") || key.includes("intro") ? (
                    <textarea rows={3} value={content[key] ?? ""} onChange={(event) => setContent({ ...content, [key]: event.target.value })} />
                  ) : (
                    <input value={content[key] ?? ""} onChange={(event) => setContent({ ...content, [key]: event.target.value })} />
                  )}
                </label>
              ))}
              <button className="button-dark" type="submit">Save homepage content</button>
            </form>
          </section>
        )}

        {tab === "creators" && (
          <>
            {selected && (
              <section className="admin-card">
                <div className="cms-section-head">
                  <div>
                    <div className="eyebrow">Selected profile</div>
                    <h2>Edit {selected.display_name}.</h2>
                  </div>
                  <button type="button" className="button-outline" onClick={() => setSelected(null)}>Tutup</button>
                </div>
                <form className="admin-form" onSubmit={saveProfile}>
                  <div className="admin-row">
                    <label>Display name<input value={selected.display_name} onChange={(event) => setSelected({ ...selected, display_name: event.target.value })} /></label>
                    <label>Category<input value={selected.category} onChange={(event) => setSelected({ ...selected, category: event.target.value })} /></label>
                  </div>
                  <label>Bio<textarea rows={3} value={selected.bio} onChange={(event) => setSelected({ ...selected, bio: event.target.value })} /></label>
                  <div className="admin-row">
                    <label>Status
                      <select value={selected.status} onChange={(event) => setSelected({ ...selected, status: event.target.value as Profile["status"] })}>
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                        <option value="suspended">Suspended</option>
                      </select>
                    </label>
                    <label>Featured order<input type="number" value={selected.featured_order} onChange={(event) => setSelected({ ...selected, featured_order: Number(event.target.value) })} /></label>
                  </div>
                  <label className="checkbox-label"><input type="checkbox" checked={selected.is_featured} onChange={(event) => setSelected({ ...selected, is_featured: event.target.checked })} /> Show in featured section</label>
                  <button className="button-dark" type="submit">Save creator</button>
                </form>
              </section>
            )}

            <section className="admin-card">
              <div className="eyebrow">Creator directory</div>
              <h2>Manage creators.</h2>
              <div className="cms-toolbar">
                <input type="search" placeholder="Cari nama, username, atau kategori..." value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }} />
                <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(0); }} aria-label="Status">
                  <option value="">Semua status</option>
                  {STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </div>
              <p className="cms-count">{shownProfiles.length} dari {profiles.length} kreator</p>
              <div className="cms-table">
                {pageProfiles.map((profile) => (
                  <button
                    type="button"
                    className={`cms-row ${selected?.id === profile.id ? "selected" : ""}`}
                    key={profile.id}
                    onClick={() => { setSelected(profile); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                  >
                    <span><strong>{profile.display_name}</strong><small>{profile.username} · {profile.category}</small></span>
                    <span className="cms-status">{profile.status}{profile.is_featured ? " · featured" : ""}</span>
                  </button>
                ))}
                {shownProfiles.length === 0 && <p className="hero-copy">Tidak ada kreator yang cocok.</p>}
              </div>
              {totalPages > 1 && (
                <div className="cms-pager">
                  <button type="button" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>‹ Sebelumnya</button>
                  <span>Halaman {safePage + 1} dari {totalPages}</span>
                  <button type="button" disabled={safePage + 1 >= totalPages} onClick={() => setPage(safePage + 1)}>Berikutnya ›</button>
                </div>
              )}
            </section>
          </>
        )}

        {tab === "analytics" && <AnalyticsPanel />}

        {tab === "riset" && <RisetAccessPanel />}

        {tab === "brands" && (
          <section className="admin-card">
            <div className="eyebrow">Brands</div>
            <h2>Brand partners.</h2>
            <p className="hero-copy">Kelola logo dan partner di halaman khusus.</p>
            <Link className="button-dark" href="/superadmin/brands">Open brand manager ↗</Link>
          </section>
        )}

        {tab === "faq" && (
          <section className="admin-card">
            <div className="eyebrow">FAQ</div>
            <h2>FAQ content.</h2>
            <p className="hero-copy">Tambah, edit, dan urutkan FAQ homepage.</p>
            <Link className="button-dark" href="/superadmin/faq">Open FAQ editor ↗</Link>
          </section>
        )}

        {tab === "media" && (
          <section className="cms-placeholder admin-card">
            <div className="eyebrow">Media</div>
            <h2>Media library.</h2>
            <p className="hero-copy">Gunakan Supabase Storage untuk mengelola avatar dan aset brand.</p>
          </section>
        )}

        {tab === "settings" && (
          <section className="cms-placeholder admin-card">
            <div className="eyebrow">Settings</div>
            <h2>System settings.</h2>
            <p className="hero-copy">Pengaturan domain dan integrasi akan ditambahkan sebelum production.</p>
          </section>
        )}
      </div>
    </main>
  );
}
