"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import { MCN_SOURCE } from "@/lib/riset-mcn";
import { campaignIsNear, daysUntil, type Campaign, type Platform } from "@/lib/research";

export type Product = {
  id: string;
  platform: Platform;
  title: string;
  category: string | null;
  image_url: string | null;
  product_url: string | null;
  shop_name: string | null;
  location: string | null;
  price_idr: number | null;
  original_price_idr: number | null;
  rating: number | null;
  review_count: number | null;
  period: string | null;
  sold_period: number | null;
  sold_month_est: number | null;
  revenue_month_est_idr: number | null;
  growth_percent: number | null;
  commission_percent: number | null;
  launch_date: string | null;
  breakout_score: number;
  is_breakout: boolean;
  is_sweet_spot: boolean;
  competitor_shops: number | null;
  is_low_competition: boolean;
  seasonal_tag: string | null;
  is_risky: boolean;
  risk_reason: string | null;
  source: string;
  last_scraped_at: string;
};

export type Niche = { id: string; term: string };
export type ImportLog = { id: string; source: string; platform: string; period: string | null; rows_in: number; rows_saved: number; note: string | null; created_at: string };

const COLUMNS =
  "id,platform,title,category,image_url,product_url,shop_name,location,price_idr,original_price_idr,rating,review_count,period,sold_period,sold_month_est,revenue_month_est_idr,growth_percent,commission_percent,launch_date,breakout_score,is_breakout,is_sweet_spot,competitor_shops,is_low_competition,seasonal_tag,is_risky,risk_reason,source,last_scraped_at";

type ResearchState = {
  status: "loading" | "denied" | "ready";
  denial: string;
  userId: string | null;
  displayName: string;
  products: Product[];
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
  const [displayName, setDisplayName] = useState("admin");
  const [products, setProducts] = useState<Product[]>([]);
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
    const all: Product[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await client.from("research_products").select(COLUMNS).order("id").range(from, from + 999);
      if (error) {
        setFlash(error.message);
        break;
      }
      all.push(...((data as Product[]) ?? []));
      if (!data || data.length < 1000) break;
    }
    // Once the MCN dashboard has delivered, TikTok Shop shows only its figures: older scraped rows carry lifetime
    // totals that would outrank every monthly number. They stay in the database.
    const fromDashboard = all.some((row) => row.source === MCN_SOURCE);
    setProducts(fromDashboard ? all.filter((row) => row.platform !== "tiktok" || row.source === MCN_SOURCE) : all);
    const [campaignRows, watchRows, nicheRows, importRows] = await Promise.all([
      client.from("research_campaigns").select("key,name,starts_on,peak_on,ends_on,keywords").order("sort_order"),
      client.from("research_watchlist").select("product_id"),
      client.from("research_niches").select("id,term").order("created_at"),
      client.from("research_imports").select("id,source,platform,period,rows_in,rows_saved,note,created_at").order("created_at", { ascending: false }).limit(12),
    ]);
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
        setDenial("Silakan login sebagai admin terlebih dahulu.");
        return setStatus("denied");
      }
      const { data: isAdmin } = await client.rpc("is_admin");
      if (isAdmin !== true) {
        setDenial("Riset Produk hanya tersedia untuk admin.");
        return setStatus("denied");
      }
      const meta = data.user.user_metadata as { full_name?: string; name?: string } | undefined;
      setDisplayName(meta?.full_name || meta?.name || data.user.email?.split("@")[0] || "admin");
      setUserId(data.user.id);
      setStatus("ready");
      reload();
    });
  }, [reload]);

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
    status, denial, userId, displayName, products, campaigns, nearKeys, campaignName, nextCampaignDays, watch, niches, imports, loading, now,
    flash, setFlash, reload, toggleWatch, addNiche, removeNiche, signOut,
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
