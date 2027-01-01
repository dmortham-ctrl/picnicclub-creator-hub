import Link from "next/link";
import { BrandLogo } from "@/app/components/brand-logo";

export function CmsSidebar() {
  return <aside className="cms-sidebar"><BrandLogo href="/" /><nav><span className="sidebar-label">Workspace</span><Link href="/superadmin">Dashboard</Link><Link href="/superadmin?tab=analytics">Analytics</Link><Link href="/superadmin/homepage">Homepage</Link><Link href="/superadmin/creators">Creators</Link><Link href="/superadmin/statistik">Statistik kreator</Link><Link href="/superadmin/join">Pendaftaran agency</Link><Link href="/superadmin/levels">Creator levels</Link><Link href="/superadmin/brands">Brands</Link><Link href="/userpanel/riset">Riset produk</Link><Link href="/superadmin/tiktok-shop">API TikTok Shop</Link><Link href="/superadmin/tiktok-produk">Tes produk API</Link><Link href="/superadmin/tiktok-inspirasi">Tes inspirasi API</Link><Link href="/superadmin/faq">FAQ</Link><span className="sidebar-label">System</span><Link href="/superadmin/media">Media</Link><Link href="/superadmin/settings">Settings</Link><Link href="/">View website ↗</Link></nav></aside>;
}
