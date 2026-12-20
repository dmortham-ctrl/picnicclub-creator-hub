"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";

/** Only what the grid shows: nothing else about a creator is sent to the browser. */
export type TopCreator = { id: string; username: string; name: string; avatar: string; followers: string; views: string };

const UsersIcon = () => <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .7 3.2 2.4 3.5 5.2" /></svg>;
const PlayIcon = () => <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5Z" /></svg>;

/** Where a card starts from, and when it launches. */
type Flight = { delay: number; x: number; y: number; s: number };

const rand = (min: number, max: number) => min + Math.random() * (max - min);

/** Every card flies in from its own random direction, one after another in a shuffled order. */
function randomFlights(count: number): Flight[] {
  const order = Array.from({ length: count }, (_, i) => i).sort(() => Math.random() - 0.5);
  const flights: Flight[] = new Array(count);
  order.forEach((cardIndex, rank) => {
    const delay = 0.1 + rank * 0.028 + rand(0, 0.04);
    if (Math.random() < 0.12) {
      flights[cardIndex] = { delay, x: 0, y: rand(10, 30), s: 0 }; // a few simply pop in
      return;
    }
    const angle = rand(0, Math.PI * 2);
    const distance = rand(520, 980);
    flights[cardIndex] = { delay, x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, s: rand(0.4, 0.7) };
  });
  return flights;
}

/** Fisher-Yates shuffle of a copy. */
function shuffled<T>(list: T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** One full screen: the top creators, each with photo, name, followers and views. The order is reshuffled on every page load (the page itself is cached, so the shuffle happens in the browser while the cards are still held back). They fly in when the screen first comes into view. */
export function TopCreators({ creators }: { creators: TopCreator[] }) {
  const [items, setItems] = useState(creators);
  useEffect(() => { setItems(shuffled(creators)); }, [creators]);
  // flights: null = not played yet (cards held back)
  const [flights, setFlights] = useState<Flight[] | null>(null);
  const [seen, setSeen] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setSeen(true); observer.disconnect(); } }, { threshold: 0.2 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!seen) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setFlights([]); return; }
    setFlights(randomFlights(items.length));
  }, [seen, items.length]);

  if (items.length === 0) return null;
  return (
    <section className="top100" ref={ref} aria-labelledby="top100-title">
      <h2 id="top100-title" className="sr-only">Top Creators</h2>
      <ul className="top100-grid">
        {items.map((creator, index) => {
          const fly = flights?.[index];
          const state = flights === null ? " top100-wait" : fly ? " top100-fly" : "";
          const style = fly ? ({ "--delay": `${fly.delay}s`, "--fx": `${fly.x}px`, "--fy": `${fly.y}px`, "--fs": fly.s } as CSSProperties) : undefined;
          return (
            <li key={creator.id} className={state.trim()} style={style}>
              <Link href={`/creators/${creator.username}`} className="top100-card">
                <span className="top100-photo"><Image src={creator.avatar} alt="" width={240} height={240} sizes="(max-width: 560px) 25vw, 90px" /></span>
                <strong>{creator.name}</strong>
                <span className="top100-stat"><UsersIcon /><b>{creator.followers}</b><span className="sr-only"> followers</span></span>
                <span className="top100-stat"><PlayIcon /><b>{creator.views}</b><span className="sr-only"> views video</span></span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="top100-foot"><Link href="/creators" className="top100-all">Lihat semua creator <span aria-hidden="true">→</span></Link></div>
    </section>
  );
}
