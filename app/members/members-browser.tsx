"use client";
import { useMemo, useState } from "react";
import { Profile } from "@/lib/types";
import { CreatorCard } from "../components/creator-card";

export function MembersBrowser({ profiles }: { profiles: Profile[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");

  // "Random", "RANDOM" and "random" are one category: group by lower case, show the most used spelling.
  const categories = useMemo(() => {
    const spellings = new Map<string, Map<string, number>>();
    for (const p of profiles) {
      const label = p.category?.trim();
      if (!label) continue;
      const counts = spellings.get(label.toLowerCase()) ?? new Map<string, number>();
      counts.set(label, (counts.get(label) ?? 0) + 1);
      spellings.set(label.toLowerCase(), counts);
    }
    return Array.from(spellings, ([key, counts]) => ({ key, label: [...counts].sort((a, b) => b[1] - a[1])[0][0] })).sort((a, b) => a.label.localeCompare(b.label));
  }, [profiles]);

  // Creators with a photo first, and the higher levels before the rest; the saved order decides inside each group.
  const ordered = useMemo(() => {
    const rank = (p: Profile) => (p.avatar_url ? 0 : 3) + (p.level === "All Star" ? 0 : p.level === "Featured" ? 1 : 2);
    return profiles.map((p, i) => ({ p, i })).sort((a, b) => rank(a.p) - rank(b.p) || a.i - b.i).map((x) => x.p);
  }, [profiles]);

  const filtered = ordered.filter((p) => {
    const matchesQuery = `${p.display_name} ${p.username} ${p.category}`
      .toLowerCase()
      .includes(query.trim().toLowerCase());
    const matchesCategory = category === "all" || p.category?.trim().toLowerCase() === category;
    return matchesQuery && matchesCategory;
  });

  return (
    <>
      <div className="directory-controls">
        <span className="eyebrow" style={{ alignSelf: "center" }}>{filtered.length} creators found</span>
        <div className="directory-inputs">
          <select
            className="search"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter kategori"
          >
            <option value="all">Semua kategori</option>
            {categories.map((c) => (
              <option key={c.key} value={c.key}>{c.label}</option>
            ))}
          </select>
          <input
            className="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search creator or niche..."
            aria-label="Search creator"
          />
        </div>
      </div>
      {filtered.length > 0 ? (
        <div className="profile-grid">
          {filtered.map((profile) => (
            <CreatorCard key={profile.id} profile={profile} />
          ))}
        </div>
      ) : (
        <div className="directory-empty">
          <p>Tidak ada creator yang cocok.</p>
          <button
            className="button-outline"
            type="button"
            onClick={() => { setQuery(""); setCategory("all"); }}
          >
            Reset pencarian
          </button>
        </div>
      )}
    </>
  );
}
