import type { NextConfig } from "next";
import { wordpressRedirects } from "./lib/redirects";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).host
  : undefined;

// After the DNS cutover, picnicclub.id/wp-content/** hits this app instead of
// WordPress and would 404. Until the media is moved into Supabase Storage,
// set LEGACY_MEDIA_ORIGIN (e.g. the old host's URL or a preserved subdomain)
// to keep hot-linked images resolving. Unset in local dev.
const legacyMediaOrigin = process.env.LEGACY_MEDIA_ORIGIN?.replace(/\/$/, "");

const nextConfig: NextConfig = {
  async redirects() {
    return [
      ...wordpressRedirects,
      // The creator catalog used to live at /members.
      { source: "/members", destination: "/creators", permanent: true },
      { source: "/members/:username", destination: "/creators/:username", permanent: true },
      { source: "/affiliate-disclosure", destination: "/", permanent: true },
      // A minisite lives at /username; the older /@username links keep working by redirecting there.
      { source: "/@:username", destination: "/:username", permanent: true },
      // Riset Produk moved to the member area when it was opened to every account (17 December 2026).
      { source: "/superadmin/riset/:path*", destination: "/userpanel/riset/:path*", permanent: false },
    ];
  },
  async rewrites() {
    return legacyMediaOrigin
      ? [{ source: "/wp-content/:path*", destination: `${legacyMediaOrigin}/wp-content/:path*` }]
      : [];
  },
  images: {
    // Route Supabase Storage images through Supabase's own resizer instead of
    // Vercel's metered optimizer (which 402s once its quota is spent). See
    // lib/supabase-image-loader.ts.
    loader: "custom",
    loaderFile: "./lib/supabase-image-loader.ts",
    remotePatterns: [
      { protocol: "https", hostname: "picnicclub.id" },
      { protocol: "https", hostname: "i.pravatar.cc" }, // demo avatars
      ...(supabaseHost
        ? [{ protocol: "https" as const, hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }]
        : []),
    ],
  },
};

export default nextConfig;
