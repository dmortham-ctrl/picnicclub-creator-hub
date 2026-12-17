"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { McnListKey, McnPlatform } from "@/lib/riset-mcn";
import { useResearch, type Product } from "./research-context";
import type { SortKey } from "./filters";

/** One page of a ranking, as public.research_feed takes it. `category` null pools every category's ranking. */
export type FeedQuery = {
  platform: McnPlatform;
  list: McnListKey;
  category: string | null;
  above?: number | null;
  upTo?: number | null;
  search?: string;
  sort?: SortKey;
  saved?: boolean;
  limit: number;
  offset?: number;
};

export type Feed = { rows: Product[]; total: number };

export async function fetchFeed(query: FeedQuery): Promise<Feed> {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  const { data, error } = await supabase.rpc("research_feed", {
    p_platform: query.platform,
    p_list: query.list,
    p_category: query.category,
    p_above: query.above ?? null,
    p_upto: query.upTo ?? null,
    p_search: query.search ?? null,
    p_sort: query.sort ?? "rank",
    p_saved: query.saved ?? false,
    p_limit: query.limit,
    p_offset: query.offset ?? 0,
  });
  if (error) throw new Error(error.message);
  return data as Feed;
}

/** The page on screen; refetched when the question, the catalogue or (for the watchlist) `stamp` changes. */
export function useFeed(query: FeedQuery, stamp = 0): Feed & { loading: boolean } {
  const { version, setFlash } = useResearch();
  const key = JSON.stringify(query);
  const [state, setState] = useState<Feed & { loading: boolean }>({ rows: [], total: 0, loading: true });

  useEffect(() => {
    let alive = true;
    setState((current) => ({ ...current, loading: true }));
    fetchFeed(JSON.parse(key) as FeedQuery)
      .then((feed) => alive && setState({ ...feed, loading: false }))
      .catch((error: Error) => {
        if (!alive) return;
        setFlash(error.message);
        setState({ rows: [], total: 0, loading: false });
      });
    return () => {
      alive = false;
    };
  }, [key, version, stamp, setFlash]);

  return state;
}
