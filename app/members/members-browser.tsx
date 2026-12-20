"use client";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CatalogEntry } from "@/lib/types";
import { nicheOf } from "@/lib/niche";
import { compact } from "@/lib/format";

const SORTS = [
  ["rank", "Peringkat"],
  ["followers", "Followers terbanyak"],
  ["views", "Views terbanyak"],
  ["name", "Nama A-Z"],
] as const;
type Sort = (typeof SORTS)[number][0];
const PAGE = 24;

export function MembersBrowser({ entries }: { entries: CatalogEntry[] }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("followers");
  const [shown, setShown] = useState(PAGE);

  const rows = useMemo(() => entries.map((entry) => ({ ...entry, niche: nicheOf(entry.profile.category) })), [entries]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = rows.filter((r) => {
      return !needle || `${r.profile.display_name} ${r.profile.username} ${r.profile.category} ${r.niche}`.toLowerCase().includes(needle);
    });
    const rankOf = (r: (typeof rows)[number]) => r.stats?.ranking ?? Number.MAX_SAFE_INTEGER;
    const score = (r: (typeof rows)[number]) => (sort === "followers" ? r.stats?.followers : sort === "views" ? r.stats?.views : 0) ?? 0;
    return list
      .map((r, i) => ({ r, i }))
      .sort((a, b) => (sort === "name" ? a.r.profile.display_name.localeCompare(b.r.profile.display_name) : sort === "rank" ? Math.sign(rankOf(a.r) - rankOf(b.r)) : score(b.r) - score(a.r)) || a.i - b.i)
      .map((x) => x.r);
  }, [rows, query, sort]);

  const reset = () => { setQuery(""); setShown(PAGE); };

  return (
    <div className="cat-layout">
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
                      <div><dt>Views video</dt><dd>{stats ? compact(stats.views) : "-"}</dd></div>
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
