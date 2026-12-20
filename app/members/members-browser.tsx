"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CatalogEntry } from "@/lib/types";
import { NICHES, nicheOf } from "@/lib/niche";
import { compact } from "@/lib/format";

const LEVELS = ["All Star", "Featured", "Rising"] as const;
const SORTS = [
  ["followers", "Followers terbanyak"],
  ["sales", "Penjualan terbanyak"],
  ["name", "Nama A-Z"],
] as const;
type Sort = (typeof SORTS)[number][0];
const PAGE = 24;

const toggle = (list: string[], value: string) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

export function MembersBrowser({ entries }: { entries: CatalogEntry[] }) {
  const [query, setQuery] = useState("");
  const [levels, setLevels] = useState<string[]>([]);
  const [niches, setNiches] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>("followers");
  const [shown, setShown] = useState(PAGE);
  const [filtersOpen, setFiltersOpen] = useState(true);

  // On a phone the filters start folded away so the creators come first.
  useEffect(() => { if (window.matchMedia("(max-width: 900px)").matches) setFiltersOpen(false); }, []);

  const rows = useMemo(() => entries.map((entry) => ({ ...entry, niche: nicheOf(entry.profile.category) })), [entries]);
  const levelCount = (level: string) => rows.filter((r) => r.profile.level === level).length;
  const nicheCount = (niche: string) => rows.filter((r) => r.niche === niche).length;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (levels.length && !levels.includes(r.profile.level ?? "Rising")) return false;
      if (niches.length && !niches.includes(r.niche)) return false;
      return !needle || `${r.profile.display_name} ${r.profile.username} ${r.profile.category} ${r.niche}`.toLowerCase().includes(needle);
    });
    const score = (r: (typeof rows)[number]) => (sort === "followers" ? r.stats?.followers : sort === "sales" ? r.stats?.items_sold : 0) ?? 0;
    return list
      .map((r, i) => ({ r, i }))
      .sort((a, b) => (sort === "name" ? a.r.profile.display_name.localeCompare(b.r.profile.display_name) : score(b.r) - score(a.r)) || a.i - b.i)
      .map((x) => x.r);
  }, [rows, query, levels, niches, sort]);

  const filtering = levels.length > 0 || niches.length > 0 || query.trim() !== "";
  const reset = () => { setQuery(""); setLevels([]); setNiches([]); setShown(PAGE); };

  return (
    <div className="cat-layout">
      <aside className="cat-filters">
        <div className="cat-filters-head">
          <button type="button" className="cat-filters-toggle" onClick={() => setFiltersOpen((open) => !open)} aria-expanded={filtersOpen}>Filter kreator</button>
          <button type="button" className="cat-reset" onClick={reset} disabled={!filtering}>Reset</button>
        </div>
        {filtersOpen && (
          <>
            <fieldset className="cat-group">
              <legend>Level kreator</legend>
              {LEVELS.map((level) => (
                <label key={level} className="cat-check">
                  <input type="checkbox" checked={levels.includes(level)} onChange={() => { setLevels(toggle(levels, level)); setShown(PAGE); }} />
                  <span>{level}</span>
                  <small>{levelCount(level)}</small>
                </label>
              ))}
            </fieldset>
            <fieldset className="cat-group">
              <legend>Niche</legend>
              {NICHES.filter((niche) => nicheCount(niche) > 0).map((niche) => (
                <label key={niche} className="cat-check">
                  <input type="checkbox" checked={niches.includes(niche)} onChange={() => { setNiches(toggle(niches, niche)); setShown(PAGE); }} />
                  <span>{niche}</span>
                  <small>{nicheCount(niche)}</small>
                </label>
              ))}
            </fieldset>
          </>
        )}
      </aside>

      <section className="cat-main">
        <div className="cat-toolbar">
          <input className="cat-search" value={query} onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }} placeholder="Cari nama atau niche" aria-label="Cari kreator" />
          <select className="cat-sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Urutkan">
            {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>

        {filtered.length > 0 ? (
          <>
            <div className="cat-grid">
              {filtered.slice(0, shown).map(({ profile, stats, niche }) => (
                <article key={profile.id} className="cat-card">
                  <Link href={`/members/${profile.username}`} className="cat-photo" aria-label={`Lihat profil ${profile.display_name}`}>
                    {profile.avatar_url
                      ? <Image src={profile.avatar_url} alt={profile.display_name} width={400} height={400} sizes="(max-width: 600px) 50vw, 300px" />
                      : <span className="cat-photo-empty" aria-hidden="true">{(profile.display_name || profile.username).trim().charAt(0)}</span>}
                    <span className={`cat-level cat-level-${(profile.level ?? "Rising").toLowerCase().replace(" ", "")}`}>{profile.level ?? "Rising"}</span>
                  </Link>
                  <div className="cat-body">
                    <h3>{profile.display_name}</h3>
                    <p className="cat-niche">{niche}</p>
                    <dl className="cat-stats">
                      <div><dt>Followers</dt><dd>{stats ? compact(stats.followers) : "-"}</dd></div>
                      <div><dt>Terjual</dt><dd>{stats ? compact(stats.items_sold) : "-"}</dd></div>
                    </dl>
                    <Link href={`/members/${profile.username}`} className="cat-open">Lihat profil <span aria-hidden="true">→</span></Link>
                  </div>
                </article>
              ))}
            </div>
            {shown < filtered.length && (
              <div className="cat-more"><button type="button" className="button-outline" onClick={() => setShown((n) => n + PAGE)}>Tampilkan lebih banyak</button></div>
            )}
          </>
        ) : (
          <div className="directory-empty">
            <p>Tidak ada creator yang cocok.</p>
            <button className="button-outline" type="button" onClick={reset}>Reset pencarian</button>
          </div>
        )}
      </section>
    </div>
  );
}
