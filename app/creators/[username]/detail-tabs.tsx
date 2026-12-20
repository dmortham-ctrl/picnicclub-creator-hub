"use client";
import { ReactNode, useState } from "react";

export function DetailTabs({ profile, stats }: { profile: ReactNode; stats: ReactNode }) {
  const [tab, setTab] = useState<"profile" | "stats">("profile");
  return (
    <>
      <div className="det-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "profile"} className={tab === "profile" ? "on" : ""} onClick={() => setTab("profile")}>Profil</button>
        <button type="button" role="tab" aria-selected={tab === "stats"} className={tab === "stats" ? "on" : ""} onClick={() => setTab("stats")}>Statistik</button>
      </div>
      <div role="tabpanel">{tab === "profile" ? profile : stats}</div>
    </>
  );
}
