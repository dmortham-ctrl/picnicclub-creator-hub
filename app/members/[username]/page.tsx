import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCreatorDetail, getPublishedProfiles } from "@/lib/data";
import { nicheOf } from "@/lib/niche";
import { compact, rupiah } from "@/lib/format";
import { SiteNav } from "../../components/site-nav";
import { TrackView } from "../../components/analytics";
import { DetailTabs } from "./detail-tabs";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  const profiles = await getPublishedProfiles();
  return profiles.map((profile) => ({ username: profile.username }));
}

type Params = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { username } = await params;
  const data = await getCreatorDetail(username);
  if (!data) return { title: "Kreator tidak ditemukan | Picnic Club", robots: { index: false, follow: false } };
  const { profile } = data;
  const title = `${profile.display_name} - kreator ${nicheOf(profile.category)} | Picnic Club`;
  const description = profile.bio || `Profil dan statistik ${profile.display_name}, kreator ${nicheOf(profile.category)} di Picnic Club.`;
  return { title, description, alternates: { canonical: `/members/${profile.username}` }, openGraph: { title, description, images: profile.avatar_url ? [{ url: profile.avatar_url }] : undefined } };
}

const PERIOD = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default async function CreatorDetailPage({ params }: Params) {
  const { username } = await params;
  const data = await getCreatorDetail(username);
  if (!data) notFound();
  const { profile, stats, tiktok } = data;
  const niche = nicheOf(profile.category);
  const level = profile.level ?? "Rising";

  const profileTab = (
    <div className="det-grid">
      <section className="det-card">
        <h2>Tentang kreator</h2>
        {profile.bio && <p className="det-bio">{profile.bio}</p>}
        <dl className="det-facts">
          <div><dt>Niche</dt><dd>{niche}</dd></div>
          <div><dt>Level</dt><dd>{level}</dd></div>
          <div><dt>Minisite</dt><dd>picnicclub.id/{profile.username}</dd></div>
        </dl>
      </section>
      <section className="det-card">
        <h2>Media sosial</h2>
        <div className="det-social">
          <span className="det-social-icon" aria-hidden="true">♪</span>
          <div><strong>{stats ? compact(stats.followers) : "-"}</strong><span>Followers TikTok</span></div>
          {tiktok && <a href={`https://www.tiktok.com/@${tiktok}`} target="_blank" rel="noopener noreferrer">@{tiktok} ↗</a>}
        </div>
      </section>
    </div>
  );

  const tiles: [string, string][] = stats
    ? [
        ["Followers TikTok", compact(stats.followers)],
        ["Total penjualan", rupiah(stats.gmv)],
        ["Pesanan", stats.orders.toLocaleString("id-ID")],
        ["Produk terjual", stats.items_sold.toLocaleString("id-ID")],
        ["Views video", compact(stats.views)],
        ["Video diunggah", stats.videos.toLocaleString("id-ID")],
        ["Sesi LIVE", stats.live_streams.toLocaleString("id-ID")],
      ]
    : [];
  const statsTab = stats ? (
    <section className="det-card">
      <h2>Performa TikTok Shop</h2>
      <div className="det-tiles">{tiles.map(([label, value]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</div>
      <p className="det-note">Data TikTok Shop, {PERIOD.format(new Date(stats.period_start))} - {PERIOD.format(new Date(stats.period_end))}.</p>
    </section>
  ) : (
    <section className="det-card"><h2>Performa TikTok Shop</h2><p className="det-note">Statistik kreator ini belum tersedia.</p></section>
  );

  return (
    <main className="directory">
      <TrackView />
      <SiteNav />
      <div className="det-wrap">
        <Link href="/members" className="det-back">← Kembali ke katalog</Link>
        <header className="det-hero">
          {profile.avatar_url
            ? <Image className="det-photo" src={profile.avatar_url} alt={profile.display_name} width={640} height={640} priority />
            : <span className="det-photo det-photo-empty" aria-hidden="true">{(profile.display_name || profile.username).trim().charAt(0)}</span>}
          <div className="det-info">
            <span className="det-level">{level}</span>
            <h1>{profile.display_name}</h1>
            <p className="det-sub">{niche} · @{profile.username}</p>
            <div className="det-actions">
              <Link href={`/${profile.username}`} className="button-dark">Buka minisite →</Link>
              <Link href="/contact" className="button-outline">Ajak kolaborasi</Link>
            </div>
          </div>
        </header>
        <DetailTabs profile={profileTab} stats={statsTab} />
      </div>
    </main>
  );
}
