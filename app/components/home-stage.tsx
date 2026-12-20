"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { TopCreators, type TopCreator } from "./top-creators";

const HERO_MS = 13500; // long enough for the three award posters to take their turn
const TOP_MS = 13000; // the cards fly in (about 3.5 s), then stay put so they can be read and clicked

/**
 * The top of the home page. On a wide screen the hero and the Top 100 take turns filling it; on a phone,
 * a tablet, or with reduced motion they simply follow each other and the cards fly in once they scroll into view.
 */
export function HomeStage({ children, creators }: { children: ReactNode; creators: TopCreator[] }) {
  const [mode, setMode] = useState<"alternate" | "stack" | null>(null); // null until the screen has been measured
  const [slide, setSlide] = useState<0 | 1>(0);
  const [paused, setPaused] = useState(false);
  const [seen, setSeen] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1181px)");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMode(wide.matches && !still.matches ? "alternate" : "stack");
    sync();
    wide.addEventListener("change", sync);
    still.addEventListener("change", sync);
    return () => { wide.removeEventListener("change", sync); still.removeEventListener("change", sync); };
  }, []);

  // Taking turns: each slide stays for its time, unless the pointer rests on the grid.
  useEffect(() => {
    if (mode !== "alternate" || paused) return;
    const timer = setTimeout(() => setSlide((s) => (s === 0 ? 1 : 0)), slide === 0 ? HERO_MS : TOP_MS);
    return () => clearTimeout(timer);
  }, [mode, slide, paused]);

  // Stacked: play the entrance once, when the grid first comes into view.
  useEffect(() => {
    if (mode !== "stack" || !topRef.current) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setSeen(true); observer.disconnect(); } }, { threshold: 0.12 });
    observer.observe(topRef.current);
    return () => observer.disconnect();
  }, [mode]);

  const alternating = mode === "alternate";
  const active = alternating ? slide === 1 : seen;
  return (
    <div className={`stage${mode === "stack" ? " is-stacked" : ""}`}>
      <div className={`stage-slide stage-slide-hero${slide === 0 ? " is-on" : ""}`} inert={alternating && slide !== 0}>{children}</div>
      <div
        ref={topRef}
        className={`stage-slide stage-slide-top${slide === 1 ? " is-on" : ""}`}
        inert={alternating && slide !== 1}
        onPointerEnter={() => setPaused(true)}
        onPointerLeave={() => setPaused(false)}
      >
        <TopCreators creators={creators} active={active} />
      </div>
      {alternating && (
        <div className="stage-dots" role="group" aria-label="Pilih tampilan">
          <button type="button" aria-label="Tampilkan hero" aria-pressed={slide === 0} className={slide === 0 ? "is-on" : undefined} onClick={() => setSlide(0)} />
          <button type="button" aria-label="Tampilkan Top 100 creators" aria-pressed={slide === 1} className={slide === 1 ? "is-on" : undefined} onClick={() => setSlide(1)} />
        </div>
      )}
    </div>
  );
}
