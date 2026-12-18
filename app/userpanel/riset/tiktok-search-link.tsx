"use client";

import type { ReactNode } from "react";
import { tiktokAppSearchUrl, tiktokSearchUrl } from "@/lib/product-link";

/**
 * A button that searches TikTok for some words. On a phone it opens the TikTok app with the words typed into its
 * search; if the app does not open (not installed, or blocked) it falls back to TikTok's website. On a computer it
 * opens the website.
 */
export function TikTokSearchLink({ term, className, children }: { term: string; className?: string; children: ReactNode }) {
  const web = tiktokSearchUrl(term);
  function open(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) return;
    event.preventDefault();
    window.location.href = tiktokAppSearchUrl(term);
    // Still looking at this page after a moment means the app did not take over.
    setTimeout(() => {
      if (!document.hidden) window.open(web, "_blank", "noopener,noreferrer");
    }, 1500);
  }
  return (
    <a className={className} href={web} target="_blank" rel="noopener noreferrer" onClick={open}>
      {children}
    </a>
  );
}
