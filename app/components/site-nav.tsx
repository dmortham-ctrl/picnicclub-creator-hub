"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export function SiteNav() {
  const [profileUrl, setProfileUrl] = useState("/admin?mode=login");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // The phone menu folds away after any navigation and on Escape.
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    const syncProfile = async (userId?: string) => {
      if (!userId) { setIsLoggedIn(false); setProfileUrl("/admin?mode=login"); return; }
      setIsLoggedIn(true);
      const { data } = await client.from("profiles").select("username").eq("owner_id", userId).maybeSingle();
      setProfileUrl(data?.username ? `/userpanel?username=${encodeURIComponent(data.username)}` : "/admin");
    };
    client.auth.getSession().then(({ data }) => syncProfile(data.session?.user.id));
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => syncProfile(session?.user.id));
    return () => listener.subscription.unsubscribe();
  }, []);

  const authLinks = <><Link href={profileUrl} className="nav-login">{isLoggedIn ? "My profile" : "Login"}</Link><Link href="/admin?mode=signup" className="nav-cta">Sign up</Link></>;
  return (
    <nav className={`nav site-nav${open ? " is-open" : ""}`}>
      <Link href="/" className="brand"><Image className="site-logo" src="/picnic-logo.png" alt="Picnic Club" width={110} height={50} priority /></Link>
      <div className="nav-links"><Link href="/about">About us</Link><Link href="/creators">Creators</Link><Link href="/#brands">For brands</Link></div>
      <div className="nav-auth">{authLinks}</div>
      <button type="button" className="nav-burger" aria-label={open ? "Tutup menu" : "Buka menu"} aria-expanded={open} aria-controls="nav-menu" onClick={() => setOpen((v) => !v)}>
        <span aria-hidden="true" />
      </button>
      {open && (
        <div id="nav-menu" className="nav-menu">
          <Link href="/about">About us</Link>
          <Link href="/creators">Creators</Link>
          <Link href="/#brands">For brands</Link>
          <Link href="/contact">Contact</Link>
          <div className="nav-menu-auth">{authLinks}</div>
        </div>
      )}
    </nav>
  );
}
