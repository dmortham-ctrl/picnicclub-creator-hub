"use client";

import { useEffect, useState } from "react";

const AWARD_MS = 4500; // each poster stays this long; matches the .orbit-award timeline in globals.css
// Shown one after another. width/height give the card each poster's own shape, so nothing is cropped.
const AWARDS = [
  { src: "/rising-star-2026.jpeg", width: 900, height: 1600, alt: "Picnic Club meraih penghargaan Rising Star MCN 2026 dari TikTok Shop Indonesia" },
  { src: "/top-9-mcn-indonesia.jpg", width: 900, height: 1272, alt: "Picnic Club peringkat 9 dari Top 30 MCN Indonesia, level S" },
  { src: "/rising-star-mcn-merah.jpg", width: 900, height: 1272, alt: "Rising Star MCN 2026 pada Tokopedia dan TikTok Shop Mega Summit 2026" },
];

/** The achievement posters on the right of the hero, one after another, round and round. */
export function HeroAwards() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; // the first poster simply stays
    for (const poster of AWARDS) new window.Image().src = poster.src; // warm the cache so no poster pops in late
    const timer = setInterval(() => setIndex((i) => (i + 1) % AWARDS.length), AWARD_MS);
    return () => clearInterval(timer);
  }, []);

  const award = AWARDS[index];
  return (
    // The key remounts the card for every poster, so each one gets its own entrance and exit.
    <div className="orbit-award" key={index}>
      <span className="oa-card" style={{ aspectRatio: `${award.width} / ${award.height}` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={award.src} alt={award.alt} width={award.width} height={award.height} />
      </span>
    </div>
  );
}
