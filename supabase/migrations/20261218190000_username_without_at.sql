-- A minisite now lives at picnicclub.id/username (no @; the old /@username links redirect there). A username can
-- therefore not be the name of a page or file at the top of the site. Keep in sync with lib/validation.ts.
alter table public.profiles drop constraint if exists profiles_username_not_reserved;
alter table public.profiles add constraint profiles_username_not_reserved check (
  username !~ '^(2025|2026|_next|about|account|admin|administrator|api|apple-icon|apple-icon\.png|assets|auth|author|blog|brand|brands|category|comments|components|contact|creators|dashboard|disclosure|faq|favicon|favicon\.ico|feed|go|hello-world|help|home|icon|icon\.png|index|join|join-shopee|l|legal|login|logout|mail|member|members|news|next|null|opengraph-image|panduan|pelanggaran|picnic|picnicclub|privacy|profile|profiles|public|r|register|report|reports|riset|robots|robots\.txt|sample-page|settings|signin|signup|sitemap|sitemap\.xml|sitemap_index\.xml|sitemaps\.xml|static|supabase|superadmin|support|tag|terms|tiktok|track|tutorial|undefined|user|userpanel|users|vercel|wp-admin|wp-content|wp-login\.php|www)$'
);
