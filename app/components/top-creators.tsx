import Image from "next/image";
import Link from "next/link";
import type { CatalogEntry } from "@/lib/types";
import { compact } from "@/lib/format";

const UsersIcon = () => <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .7 3.2 2.4 3.5 5.2" /></svg>;
const PlayIcon = () => <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5Z" /></svg>;

/** One full screen: the top 100 creators, each with photo, name, followers and views. */
export function TopCreators({ creators }: { creators: CatalogEntry[] }) {
  if (creators.length === 0) return null;
  return (
    <section className="top100" aria-labelledby="top100-title">
      <div className="top100-head">
        <h2 id="top100-title">Top {creators.length}<br />Creators.</h2>
        <div className="top100-meta">
          <p className="top100-legend"><span><UsersIcon /> Followers</span><span><PlayIcon /> Views video</span></p>
          <Link href="/creators" className="top100-all">Lihat semua creator <span aria-hidden="true">→</span></Link>
        </div>
      </div>
      <ul className="top100-grid">
        {creators.map(({ profile, stats }) => (
          <li key={profile.id}>
            <Link href={`/creators/${profile.username}`} className="top100-card">
              <Image src={profile.avatar_url} alt="" width={104} height={104} sizes="52px" />
              <span className="top100-info">
                <strong>{profile.display_name}</strong>
                <span><UsersIcon /><b>{stats ? compact(stats.followers) : "-"}</b><span className="sr-only"> followers</span></span>
                <span><PlayIcon /><b>{stats ? compact(stats.views) : "-"}</b><span className="sr-only"> views video</span></span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
