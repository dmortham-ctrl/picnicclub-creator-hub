import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { AUTHORIZE_URL, SHOP_STATE_PREFIX, shopConfig } from "@/lib/tiktok-shop";
import { fail, requireAdmin, STATE_COOKIE } from "@/lib/tiktok-shop-server";

// Sends the admin to TikTok's consent page for the shop.
export async function GET() {
  const admin = await requireAdmin();
  if (!admin.supabase) return admin.response;
  const config = shopConfig();
  if (!config) return fail("Kunci aplikasi TikTok Shop belum diisi di Vercel.", 503);
  const state = SHOP_STATE_PREFIX + randomBytes(16).toString("hex");
  const response = NextResponse.redirect(`${AUTHORIZE_URL}?${new URLSearchParams({ service_id: config.serviceId, state })}`);
  response.cookies.set(STATE_COOKIE, state, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/superadmin/tiktok-shop", maxAge: 1800 });
  return response;
}
