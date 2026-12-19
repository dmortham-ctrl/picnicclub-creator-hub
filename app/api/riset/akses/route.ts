import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSupabase } from "@/lib/supabase-server";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { ACCESS_DAYS, bioHasLink, parseTikTokHandle, readTikTokBio } from "@/lib/riset-access";

// Opens Riset Produk for a member whose TikTok bio shows picnicclub.id/username. The bio is read here, on the
// server, and only this route knows the secret the database function wants, so the check cannot be skipped.
const bodySchema = z.object({ handle: z.string().max(100).optional() });

type Result = "ok" | "no-link" | "not-found" | "unreachable" | "no-profile" | "taken" | "handle-needed" | "bad-handle";
const reply = (result: Result, extra: Record<string, unknown> = {}, status = 200) => NextResponse.json({ result, ...extra }, { status });

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });

  const client = await getServerSupabase();
  const user = client ? (await client.auth.getUser()).data.user : null;
  if (!client || !user) return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  if (!rateLimit(`riset-akses:${user.id}`, 8, 10 * 60_000) || !rateLimit(`riset-akses-ip:${clientIp(request)}`, 30, 10 * 60_000)) {
    return NextResponse.json({ error: "Terlalu sering mencoba. Tunggu beberapa menit." }, { status: 429 });
  }

  const [{ data: profiles }, { data: current }] = await Promise.all([
    client.from("profiles").select("username").eq("owner_id", user.id),
    client.from("research_access").select("tiktok_handle,valid_until,manual").eq("user_id", user.id).maybeSingle(),
  ]);
  // An admin opened the access by hand (for accounts TikTok hides from the server): nothing to check.
  if (current?.manual && new Date(current.valid_until as string).getTime() > Date.now()) return reply("ok", { handle: current.tiktok_handle });
  const usernames = (profiles ?? []).map((row) => row.username as string).filter(Boolean);
  if (!usernames.length) return reply("no-profile");

  const asked = parsed.data.handle ? parseTikTokHandle(parsed.data.handle) : null;
  if (parsed.data.handle && !asked) return reply("bad-handle");
  const handle = asked ?? (current?.tiktok_handle as string | undefined);
  if (!handle) return reply("handle-needed");

  const bio = await readTikTokBio(handle);
  if (bio.status === "not-found") {
    // The account that held the access is gone or renamed.
    if (current && current.tiktok_handle === handle) await client.rpc("research_revoke_access", { p_secret: process.env.CRON_SECRET ?? "", p_user_id: user.id });
    return reply("not-found", { handle });
  }
  if (bio.status === "unreachable") return reply("unreachable", { handle });

  const secret = process.env.CRON_SECRET ?? "";
  // The address counts in the Website field or in the bio text.
  if (!bioHasLink(`${bio.bio}\n${bio.link ?? ""}`, usernames)) {
    if (!bio.linkRead) return reply("unreachable", { handle });
    // The profile was read and its Website field does not show the address: a member who had access for this account loses it.
    if (current && current.tiktok_handle === handle) await client.rpc("research_revoke_access", { p_secret: secret, p_user_id: user.id });
    return reply("no-link", { handle, bio: bio.bio.slice(0, 300), link: bio.link?.slice(0, 200) ?? null, address: `picnicclub.id/${usernames[0]}` });
  }

  const { data, error } = await client.rpc("research_grant_access", { p_secret: secret, p_user_id: user.id, p_handle: handle, p_days: ACCESS_DAYS });
  if (error) return NextResponse.json({ error: "Gagal menyimpan akses. Coba lagi nanti." }, { status: 500 });
  if (data === "taken") return reply("taken", { handle });
  return reply("ok", { handle });
}
