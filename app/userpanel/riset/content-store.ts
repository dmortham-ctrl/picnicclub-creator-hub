"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { ContentRow } from "@/lib/riset-konten";
import { useResearch } from "./research-context";

const COLUMNS = "id,product_id,product_title,product_url,image_url,persona_name,platform,angle,duration_sec,output,status,scheduled_at,post_url,views,likes,orders,notes,created_at";

/** The signed-in admin's content packages (RLS only returns their own). */
export function useContents() {
  const { userId, setFlash } = useResearch();
  const [contents, setContents] = useState<ContentRow[]>([]);
  const [loadingContents, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!supabase || !userId) return;
    const { data, error } = await supabase.from("research_contents").select(COLUMNS).order("created_at", { ascending: false }).limit(500);
    if (error) setFlash(error.message);
    setContents((data as ContentRow[]) ?? []);
    setLoading(false);
  }, [userId, setFlash]);

  useEffect(() => {
    reload();
  }, [reload]);

  const update = useCallback(
    async (id: string, patch: Partial<ContentRow>) => {
      if (!supabase) return;
      const { error } = await supabase.from("research_contents").update(patch).eq("id", id);
      if (error) return setFlash(error.message);
      setContents((rows) => rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
    },
    [setFlash],
  );

  const remove = useCallback(
    async (id: string) => {
      if (!supabase) return;
      const { error } = await supabase.from("research_contents").delete().eq("id", id);
      if (error) return setFlash(error.message);
      setContents((rows) => rows.filter((row) => row.id !== id));
    },
    [setFlash],
  );

  return { contents, loadingContents, reload, update, remove };
}
