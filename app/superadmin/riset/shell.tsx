"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BrandLogo } from "@/app/components/brand-logo";
import { APIFY_ENABLED, RISET_ADMIN_TOOLS_VISIBLE } from "@/lib/features";
import { useResearch } from "./research-context";

const BASE = "/superadmin/riset";
const NAV = [
  { href: BASE, label: "Dashboard", exact: true },
  { href: `${BASE}/produk`, label: "Riset" },
  { href: `${BASE}/rekomendasi`, label: "Rekomendasi" },
  { href: `${BASE}/tren`, label: "Tren" },
  { href: `${BASE}/konten`, label: "Konten" },
  { href: `${BASE}/jadwal`, label: "Jadwal" },
  { href: `${BASE}/tutorial`, label: "Tutorial" },
];

export function ResearchShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { status, denial, displayName, flash, setFlash, signOut } = useResearch();

  return (
    <div className="th">
      <header className="th-bar">
        <div className="th-bar-inner">
          <div className="th-brand">
            <BrandLogo href="/superadmin" />
            <span className="th-brand-tag">Riset Produk</span>
          </div>
          <nav className="th-nav" aria-label="Menu riset">
            {NAV.filter((item) => APIFY_ENABLED || item.href !== `${BASE}/tren`).map((item) => {
              const active = item.exact ? path === item.href : path.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href} className={active ? "on" : ""} aria-current={active ? "page" : undefined}>
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="th-user">
            {RISET_ADMIN_TOOLS_VISIBLE && <Link href="/superadmin" className="th-ghost">← CMS</Link>}
            <span className="th-pill" title="Akun admin"><i>{displayName.slice(0, 1).toUpperCase()}</i>{displayName}</span>
            <button type="button" className="th-ghost" onClick={signOut}>Keluar</button>
          </div>
        </div>
      </header>

      <main className="th-main">
        {status === "loading" && <p className="th-state">Memeriksa akses...</p>}
        {status === "denied" && (
          <div className="th-state">
            <p>{denial}</p>
            <Link href="/admin" className="th-btn">Ke halaman login</Link>
          </div>
        )}
        {status === "ready" && (
          <>
            {flash && (
              <p className="th-flash" role="status">
                {flash}
                <button type="button" aria-label="Tutup pesan" onClick={() => setFlash("")}>×</button>
              </p>
            )}
            {children}
          </>
        )}
      </main>
      <footer className="th-foot">© 2026 Picnic Club · Riset Produk. Angka penjualan dan pendapatan adalah estimasi, bukan laporan resmi.</footer>
    </div>
  );
}
