"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import type { McnLists } from "@/lib/riset-mcn";
import { campaignIsNear, daysUntil, type Campaign, type Platform } from "@/lib/research";

export type Product = {
  id: string;
  platform: Platform;
  title: string;
  category: string | null;
  image_url: string | null;
  product_url: string | null;
  shop_name: string | null;
  price_idr: number | null;
  sold_period: number | null;
  sold_month_est: number | null;
  revenue_month_est_idr: number | null;
  commission_percent: number | null;
  seasonal_tag: string | null;
  source: string;
  last_scraped_at: string;
  /** Standing in the MCN dashboard rankings; null for rows from the earlier scrapers. */
  lists?: McnLists | null;
};

/** The catalogue's figures (public.research_summary); the products themselves are asked for page by page. */
export type Summary = {
  updated: string | null;
  total: Partial<Record<Platform, number>>;
  lists: Record<string, number>;
  seasons: Record<string, number>;
};

export const PRODUCT_COLUMNS =
  "id,platform,title,category,image_url,product_url,shop_name,price_idr,sold_period,sold_month_est,revenue_month_est_idr,commission_percent,seasonal_tag,source,last_scraped_at,lists:raw->lists";

export type Niche = { id: string; term: string };
export type ImportLog = { id: string; source: string; platform: string; period: string | null; rows_in: number; rows_saved: number; note: string | null; created_at: string };

/** The answer of /api/riset/akses. */
export type AccessAnswer = { result: "ok" | "no-link" | "not-found" | "unreachable" | "no-profile" | "taken" | "handle-needed" | "bad-handle" | "error"; handle?: string; bio?: string; link?: string | null; address?: string; error?: string };

type ResearchState = {
  status: "loading" | "denied" | "ready";
  /** Members get in once their TikTok bio shows their Picnic Club page; admins always can. */
  access: "checking" | "granted" | "locked";
  /** The TikTok account the access was last checked for. */
  accessHandle: string;
  /** The member had access, but the check on entry found the link gone. */
  accessLost: boolean;
  verifyAccess: (handle?: string) => Promise<AccessAnswer>;
  /** Members read the rankings and keep a watchlist; the rest of the panel is for admins. */
  isAdmin: boolean;
  denial: string;
  userId: string | null;
  displayName: string;
  summary: Summary | null;
  /** Goes up after an import, so that open views ask again. */
  version: number;
  campaigns: Campaign[];
  nearKeys: Set<string>;
  campaignName: Record<string, string>;
  /** Days until the next campaign that has not started yet (null when none is upcoming). */
  nextCampaignDays: number | null;
  watch: Set<string>;
  niches: Niche[];
  imports: ImportLog[];
  loading: boolean;
  now: Date;
  flash: string;
  setFlash: (message: string) => void;
  reload: () => Promise<void>;
  toggleWatch: (product: Product) => Promise<void>;
  addNiche: (term: string) => Promise<void>;
  removeNiche: (id: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const Context = createContext<ResearchState | null>(null);

export function useResearch(): ResearchState {
  const value = useContext(Context);
  if (!value) throw new Error("useResearch must be used inside <ResearchProvider>");
  return value;
}

export function ResearchProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<ResearchState["status"]>("loading");
  const [denial, setDenial] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [access, setAccess] = useState<ResearchState["access"]>("checking");
  const [accessHandle, setAccessHandle] = useState("");
  const [accessLost, setAccessLost] = useState(false);
  const [displayName, setDisplayName] = useState("Kreator");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [version, setVersion] = useState(0);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [watch, setWatch] = useState<Set<string>>(new Set());
  const [niches, setNiches] = useState<Niche[]>([]);
  const [imports, setImports] = useState<ImportLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState("");
  const now = useMemo(() => new Date(), []);

  const reload = useCallback(async () => {
    if (!supabase) return;
    const client = supabase;
    setLoading(true);
    const [summaryRow, campaignRows, watchRows, nicheRows, importRows] = await Promise.all([
      client.rpc("research_summary"),
      client.from("research_campaigns").select("key,name,starts_on,peak_on,ends_on,keywords").order("sort_order"),
      client.from("research_watchlist").select("product_id"),
      client.from("research_niches").select("id,term").order("created_at"),
      client.from("research_imports").select("id,source,platform,period,rows_in,rows_saved,note,created_at").order("created_at", { ascending: false }).limit(12),
    ]);
    if (summaryRow.error) setFlash(summaryRow.error.message);
    setSummary((summaryRow.data as Summary | null) ?? null);
    setVersion((current) => current + 1);
    setCampaigns((campaignRows.data as Campaign[]) ?? []);
    setWatch(new Set((watchRows.data ?? []).map((row) => row.product_id as string)));
    setNiches((nicheRows.data as Niche[]) ?? []);
    setImports((importRows.data as ImportLog[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setDenial("Supabase belum dikonfigurasi.");
      setStatus("denied");
      return;
    }
    const client = supabase;
    client.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        setDenial("Silakan login terlebih dahulu.");
        return setStatus("denied");
      }
      const { data: admin } = await client.rpc("is_admin");
      setIsAdmin(admin === true);
      const meta = data.user.user_metadata as { full_name?: string; name?: string } | undefined;
      setDisplayName(meta?.full_name || meta?.name || data.user.email?.split("@")[0] || "Kreator");
      setUserId(data.user.id);
      setStatus("ready");
      const { data: allowed } = await client.rpc("has_research_access");
      const { data: row } = await client.from("research_access").select("tiktok_handle").eq("user_id", data.user.id).maybeSingle();
      setAccessHandle((row?.tiktok_handle as string | undefined) ?? "");
      let granted = allowed === true;
      // Every entry checks the member's TikTok profile again first: a removed link ends the access right away. When
      // TikTok cannot be reached the database's own answer stands (it runs out within a day).
      if (admin !== true && row?.tiktok_handle) {
        try {
          const response = await fetch("/api/riset/akses", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
          const answer = (await response.json()) as AccessAnswer;
          if (answer.result === "ok") granted = true;
          else if (answer.result === "no-link" || answer.result === "not-found" || answer.result === "no-profile") {
            granted = false;
            setAccessLost(true);
          }
        } catch {
          /* keep the database's answer */
        }
      }
      setAccess(granted ? "granted" : "locked");
      if (granted) reload();
    });
  }, [reload]);

  const verifyAccess = useCallback(
    async (handle?: string): Promise<AccessAnswer> => {
      try {
        const response = await fetch("/api/riset/akses", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(handle ? { handle } : {}) });
        const answer = (await response.json().catch(() => null)) as AccessAnswer | null;
        if (!answer || (!response.ok && !answer.result)) return { result: "error", error: answer?.error ?? `Gagal (${response.status}).` };
        if (answer.result === "ok") {
          setAccessHandle(answer.handle ?? "");
          setAccess("granted");
          reload();
        }
        return answer;
      } catch {
        return { result: "error", error: "Tidak bisa menghubungi server. Coba lagi." };
      }
    },
    [reload],
  );

  const nearKeys = useMemo(() => new Set(campaigns.filter((campaign) => campaignIsNear(campaign, now)).map((campaign) => campaign.key)), [campaigns, now]);
  const campaignName = useMemo(() => Object.fromEntries(campaigns.map((campaign) => [campaign.key, campaign.name])), [campaigns]);
  const nextCampaignDays = useMemo(() => {
    const ahead = campaigns.map((campaign) => daysUntil(campaign.starts_on, now)).filter((days) => days > 0);
    return ahead.length ? Math.min(...ahead) : null;
  }, [campaigns, now]);

  const toggleWatch = useCallback(
    async (product: Product) => {
      if (!supabase || !userId) return;
      const saved = watch.has(product.id);
      const { error } = saved
        ? await supabase.from("research_watchlist").delete().eq("product_id", product.id).eq("owner_id", userId)
        : await supabase.from("research_watchlist").insert({ owner_id: userId, product_id: product.id });
      if (error) return setFlash(error.message);
      const next = new Set(watch);
      if (saved) next.delete(product.id);
      else next.add(product.id);
      setWatch(next);
    },
    [watch, userId],
  );

  const addNiche = useCallback(
    async (raw: string) => {
      if (!supabase || !userId) return;
      const term = raw.trim().replace(/\s+/g, " ").toLowerCase();
      if (term.length < 2) return setFlash("Tulis minimal 2 huruf untuk niche.");
      if (niches.some((niche) => niche.term === term)) return setFlash("Niche itu sudah ada.");
      const { data, error } = await supabase.from("research_niches").insert({ owner_id: userId, term }).select("id,term").single();
      if (error) return setFlash(error.message);
      setNiches([...niches, data as Niche]);
    },
    [niches, userId],
  );

  const removeNiche = useCallback(
    async (id: string) => {
      if (!supabase) return;
      const { error } = await supabase.from("research_niches").delete().eq("id", id);
      if (error) return setFlash(error.message);
      setNiches(niches.filter((niche) => niche.id !== id));
    },
    [niches],
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    window.location.href = "/admin";
  }, []);

  const value: ResearchState = {
    status, access, accessHandle, accessLost, verifyAccess, denial, isAdmin, userId, displayName, summary, version, campaigns, nearKeys, campaignName, nextCampaignDays, watch, niches, imports, loading, now,
    flash, setFlash, reload, toggleWatch, addNiche, removeNiche, signOut,
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
