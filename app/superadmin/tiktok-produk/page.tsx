import Link from "next/link";
import { BrandLogo } from "@/app/components/brand-logo";
import { CmsSidebar } from "../sidebar";
import { MarketList } from "@/app/userpanel/riset/market-list";

export default function TikTokProductsPage() {
  return (
    <main className="admin-wrap cms-shell">
      <CmsSidebar />
      <div className="cms-main">
        <div className="cms-header admin-topbar">
          <BrandLogo href="/superadmin" />
          <Link href="/" className="button-outline">View website ↗</Link>
        </div>
        <section className="admin-card">
          <div className="eyebrow">Uji coba / Affiliate Creator API</div>
          <h2>Semua Kategori (API).</h2>
          <div className="th" style={{ minHeight: 0, background: "transparent" }}>
            <div className="th-list"><MarketList /></div>
          </div>
        </section>
        <Link href="/superadmin" className="panel-back">← Back to CMS</Link>
      </div>
    </main>
  );
}
