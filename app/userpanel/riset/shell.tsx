"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BrandLogo } from "@/app/components/brand-logo";
import { APIFY_ENABLED, RISET_ADMIN_TOOLS_VISIBLE } from "@/lib/features";
import { AccessGate } from "./access-gate";
import { useResearch } from "./research-context";

const BASE = "/userpanel/riset";
/** Pages members cannot open: AI content writing costs money, and the import writes the catalogue. */
const ADMIN_PAGES = [`${BASE}/tren`, `${BASE}/konten`, `${BASE}/jadwal`, `${BASE}/impor-mcn`];
const NAV = [
  { href: BASE, label: "Dashboard", exact: true },
  { href: `${BASE}/produk`, label: "Riset" },
  { href: `${BASE}/tren`, label: "Tren", admin: true },
  { href: `${BASE}/konten`, label: "Konten", admin: true },
  { href: `${BASE}/jadwal`, label: "Jadwal", admin: true },
  { href: `${BASE}/tutorial`, label: "Tutorial" },
];

export function ResearchShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { status, access, denial, isAdmin, displayName, flash, setFlash, signOut } = useResearch();
  const locked = !isAdmin && ADMIN_PAGES.some((page) => path.startsWith(page));

  return (
    <div className="th">
      <header className="th-bar">
        <div className="th-bar-inner">
          <div className="th-brand">
            <BrandLogo href={isAdmin ? "/superadmin" : "/userpanel"} />
            <span className="th-brand-tag">Riset Produk</span>
          </div>
          <nav className="th-nav" aria-label="Menu riset">
            {NAV.filter((item) => (isAdmin || !item.admin) && (APIFY_ENABLED || item.href !== `${BASE}/tren`)).map((item) => {
              const active = item.exact ? path === item.href : path.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href} className={active ? "on" : ""} aria-current={active ? "page" : undefined}>
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="th-user">
            {RISET_ADMIN_TOOLS_VISIBLE && isAdmin && <Link href="/superadmin" className="th-ghost">← CMS</Link>}
            <Link href="/userpanel" className="th-ghost">← Akun saya</Link>
            <span className="th-pill" title={isAdmin ? "Akun admin" : "Akun kamu"}><i>{displayName.slice(0, 1).toUpperCase()}</i>{displayName}</span>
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
        {status === "ready" && access === "checking" && <p className="th-state">Memeriksa akses...</p>}
        {status === "ready" && access === "locked" && <AccessGate />}
        {status === "ready" && access === "granted" && (
          <>
            {flash && (
              <p className="th-flash" role="status">
                {flash}
                <button type="button" aria-label="Tutup pesan" onClick={() => setFlash("")}>×</button>
              </p>
            )}
            {locked ? <p className="th-state">Menu ini khusus admin.</p> : children}
          </>
        )}
      </main>
      <footer className="th-foot">© 2026 Picnic Club · Riset Produk. Angka penjualan dan pendapatan adalah estimasi, bukan laporan resmi.</footer>
    </div>
  );
}
