import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { creatorAuthorizeUrl, creatorConfig } from "@/lib/tiktok-creator";
import { CREATOR_COOKIE_PATH, CREATOR_STATE_COOKIE } from "@/lib/tiktok-creator-server";
import { fail, requireAdmin } from "@/lib/tiktok-shop-server";

// Sends the admin to TikTok's consent page, where the creator account logs in.
export async function GET() {
  const admin = await requireAdmin();
  if (!admin.supabase) return admin.response;
  const config = creatorConfig();
  if (!config) return fail("Kunci aplikasi kreator belum diisi di Vercel.", 503);
  const state = randomBytes(16).toString("hex");
  const response = NextResponse.redirect(creatorAuthorizeUrl(config.appKey, state));
  response.cookies.set(CREATOR_STATE_COOKIE, state, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: CREATOR_COOKIE_PATH, maxAge: 1800 });
  return response;
}
