import { NextResponse } from "next/server";
import { z } from "zod";
import { google } from "@ai-sdk/google";
import { generateObject } from "ai";
import { getServerSupabase } from "@/lib/supabase-server";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { TOOL_PLATFORM_VALUES } from "@/lib/picnic-tools";
import { affiliateUrl } from "@/lib/affiliate";
import { summaryForBrief, type ReviewSummary } from "@/lib/riset-ulasan";
import { ANGLES, CONTENT_DAILY_LIMIT, CONTENT_SYSTEM, DURATIONS, buildPrompt, outputSchema, type Persona } from "@/lib/riset-konten";

export const maxDuration = 60;

// Same model as the creator tools (app/api/tools/generate).
const MODEL = "gemini-flash-lite-latest";

const bodySchema = z.object({
  product_id: z.string().uuid(),
  persona_id: z.string().uuid().nullable(),
  platform: z.enum(TOOL_PLATFORM_VALUES),
  angle: z.enum(ANGLES.map((angle) => angle.value) as [string, ...string[]]),
  duration_sec: z.union([z.literal(DURATIONS[0]), z.literal(DURATIONS[1]), z.literal(DURATIONS[2])]),
  notes: z.string().trim().max(600).default(""),
});

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  const supabase = await getServerSupabase();
  if (!supabase) return fail("Server belum siap.", 503);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("Silakan login dulu.", 401);
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) return fail("Hanya untuk admin.", 403);
  if (!rateLimit(`riset-konten:${clientIp(request)}`, 10, 60_000)) return fail("Terlalu cepat. Tunggu sebentar lalu coba lagi.", 429);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Pilih produk, platform, dan sudut pandang dulu.", 400);
  const body = parsed.data;

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const { count } = await supabase.from("research_contents").select("id", { count: "exact", head: true }).eq("owner_id", user.id).gte("created_at", today.toISOString());
  if ((count ?? 0) >= CONTENT_DAILY_LIMIT) return fail(`Batas ${CONTENT_DAILY_LIMIT} konten per hari sudah tercapai. Coba lagi besok.`, 429);

  const { data: product } = await supabase.from("research_products").select("id,title,category,image_url,product_url").eq("id", body.product_id).maybeSingle();
  if (!product) return fail("Produk tidak ditemukan.", 404);
  let persona: Persona | null = null;
  if (body.persona_id) {
    const { data } = await supabase.from("research_personas").select("id,name,greeting,pronoun,style").eq("id", body.persona_id).maybeSingle();
    persona = data as Persona | null;
  }

  const { data: review } = await supabase.from("research_reviews").select("summary").eq("product_id", product.id).maybeSingle();
  const reviews = summaryForBrief(review?.summary as ReviewSummary | null | undefined);

  let output;
  try {
    ({ object: output } = await generateObject({
      model: google(MODEL),
      schema: outputSchema,
      temperature: 0.9,
      maxRetries: 3,
      system: CONTENT_SYSTEM,
      prompt: buildPrompt({ title: product.title, category: product.category, platform: body.platform, angle: body.angle, durationSec: body.duration_sec, persona, notes: body.notes, reviews }),
    }));
  } catch (error) {
    console.error("[riset/konten]", error);
    return fail("AI sedang sibuk. Coba lagi sebentar.", 502);
  }

  const { data: saved, error } = await supabase
    .from("research_contents")
    .insert({
      owner_id: user.id,
      product_id: product.id,
      product_title: product.title,
      product_url: product.product_url ? affiliateUrl(product.product_url) : null,
      image_url: product.image_url,
      persona_name: persona?.name ?? null,
      platform: body.platform,
      angle: body.angle,
      duration_sec: body.duration_sec,
      output,
    })
    .select("id")
    .single();
  if (error) {
    console.error("[riset/konten] save", error.message);
    return fail("Konten jadi, tapi gagal disimpan. Coba lagi.", 500);
  }
  return NextResponse.json({ id: saved.id });
}
