import Link from "next/link";
import { BrandLogo } from "@/app/components/brand-logo";
import { CmsSidebar } from "../sidebar";
import { Inspiration } from "./inspiration";

export default function TikTokInspirationPage() {
  return (
    <main className="admin-wrap cms-shell">
      <CmsSidebar />
      <div className="cms-main">
        <div className="cms-header admin-topbar">
          <BrandLogo href="/superadmin" />
          <Link href="/" className="button-outline">View website ↗</Link>
        </div>
        <section className="admin-card">
          <div className="eyebrow">Uji coba / TikTok Shop API</div>
          <h2>Inspirasi.</h2>
          <div className="th" style={{ minHeight: 0, background: "transparent" }}>
            <div className="th-list"><Inspiration /></div>
          </div>
        </section>
        <Link href="/superadmin" className="panel-back">← Back to CMS</Link>
      </div>
    </main>
  );
}
