import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ResearchProvider } from "./research-context";
import { ResearchShell } from "./shell";

export const metadata: Metadata = { title: "Riset Produk | Picnic Club", robots: { index: false, follow: false } };

export default function ResearchLayout({ children }: { children: ReactNode }) {
  return (
    <ResearchProvider>
      <ResearchShell>{children}</ResearchShell>
    </ResearchProvider>
  );
}
