-- Riset Produk, "Semua Kategori": one list of the API data for anyone with Riset access. The tables themselves stay
-- readable by admins only; this function is the single way in, and it checks the same access as the rest of Riset.
-- p_slot: '7D' or '30D' (TikTok's ranking) or 'total' (the daily record of units sold).
create function public.research_api_report(p_slot text, p_category text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  report jsonb;
begin
  if not coalesce(public.has_research_access(), false) then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_slot in ('7D', '30D') then return public.tiktok_bestseller_report(p_slot, p_category); end if;
  if p_slot <> 'total' or p_slot is null then raise exception 'unknown list' using errcode = '22023'; end if;
  report := public.tiktok_api_report(p_category, 0);
  return jsonb_build_object('until', report -> 'day', 'products', report -> 'products');
end;
$$;
revoke all on function public.research_api_report(text, text) from public, anon;
grant execute on function public.research_api_report(text, text) to authenticated;
