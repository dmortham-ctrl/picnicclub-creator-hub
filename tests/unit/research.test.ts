import { describe, expect, it } from "vitest";
import {
  breakoutScore,
  campaignIsNear,
  daysUntil,
  isJunkListing,
  isSweetSpot,
  parseImport,
  parseSoldBracket,
  riskReason,
  seasonalTag,
  toMonthly,
  withSalesDelta,
  stableImageUrl,
  fromTikTokSearch,
  isRoundedTotal,
  TIKTOK_DETAIL_SOURCE,
  topCategory,
  trendBadge,
  type Campaign,
} from "@/lib/research";
import { categorize, classifyTitle, subCategory, subsOf, CATEGORY_TOPS } from "@/lib/categories";

const now = new Date("2026-12-06T10:00:00Z");
const campaigns: Campaign[] = [
  { key: "mega_sale", name: "Mega Sale", starts_on: "2026-08-20", peak_on: "2026-12-12", ends_on: "2026-12-12", keywords: [] },
  { key: "musim_hujan", name: "Musim Hujan", starts_on: "2026-10-01", peak_on: "2027-01-15", ends_on: "2027-02-28", keywords: ["jas hujan", "payung"] },
  { key: "ramadan_lebaran", name: "Ramadan", starts_on: "2027-01-10", peak_on: "2027-03-10", ends_on: "2027-03-25", keywords: ["mukena"] },
  { key: "back_to_school", name: "Back to School", starts_on: "2027-06-15", peak_on: "2027-07-15", ends_on: "2027-08-05", keywords: ["tas sekolah"] },
];
const ctx = { usdToIdr: 16_000, campaigns, now };

describe("toMonthly", () => {
  it("scales shorter windows to 30 days and leaves months alone", () => {
    expect(toMonthly(70, "last7Day")).toBeCloseTo(300);
    expect(toMonthly(10, "lastDay")).toBe(300);
    expect(toMonthly(500, "last30Day")).toBe(500);
    expect(toMonthly(500, "2026-11")).toBe(500);
    expect(toMonthly(null, "last7Day")).toBeNull();
  });
});

describe("breakoutScore", () => {
  it("rewards fast growth, newness and volume, and caps at 100", () => {
    expect(breakoutScore({ growth: 300, launchDate: "2026-11-20", monthlySold: 300, now })).toBe(100);
    expect(breakoutScore({ growth: 1000, launchDate: "2026-11-20", monthlySold: 5000, now })).toBe(100);
  });
  it("is low for old, flat, low-volume products", () => {
    expect(breakoutScore({ growth: 0, launchDate: "2022-01-01", monthlySold: 20, now })).toBeLessThan(5);
    expect(breakoutScore({ growth: null, launchDate: null, monthlySold: null, now })).toBe(0);
  });
  it("ignores negative growth", () => {
    expect(breakoutScore({ growth: -68, launchDate: null, monthlySold: 0, now })).toBe(0);
  });
});

describe("isSweetSpot", () => {
  it("needs a comfortable price, a good rating and proven sales", () => {
    expect(isSweetSpot({ priceIdr: 75_000, rating: 4.8, monthlySold: 200 })).toBe(true);
    expect(isSweetSpot({ priceIdr: 29_999, rating: 4.9, monthlySold: 200 })).toBe(false);
    expect(isSweetSpot({ priceIdr: 150_001, rating: 4.9, monthlySold: 200 })).toBe(false);
    expect(isSweetSpot({ priceIdr: 75_000, rating: 4.6, monthlySold: 200 })).toBe(false);
    expect(isSweetSpot({ priceIdr: 75_000, rating: 4.8, monthlySold: 9 })).toBe(false);
  });
  it("does not block on a missing rating, but does on missing sales", () => {
    expect(isSweetSpot({ priceIdr: 75_000, rating: null, monthlySold: 50 })).toBe(true);
    expect(isSweetSpot({ priceIdr: 75_000, rating: 4.9, monthlySold: null })).toBe(false);
  });
});

describe("riskReason", () => {
  it("flags numbers that do not add up", () => {
    expect(riskReason({ units: 0, revenue: 50, avgPrice: null, rating: 4.8, monthlySold: 0 })).toMatch(/terjual 0/);
    expect(riskReason({ units: 100, revenue: 100, avgPrice: 10, rating: 4.8, monthlySold: 100 })).toMatch(/harga rata-rata/);
    expect(riskReason({ units: 5000, revenue: 50_000, avgPrice: 10, rating: 3.9, monthlySold: 5000 })).toMatch(/terjual besar/);
    expect(riskReason({ units: null, revenue: null, avgPrice: null, rating: 3.7, monthlySold: null })).toBe("Rating rendah");
  });
  it("returns null for ordinary products", () => {
    expect(riskReason({ units: 100, revenue: 1000, avgPrice: 10, rating: 4.8, monthlySold: 100 })).toBeNull();
  });
});

describe("seasonalTag and campaigns", () => {
  it("matches keywords in the title or category", () => {
    expect(seasonalTag("Jas Hujan Ponco Dewasa", null, campaigns)).toBe("musim_hujan");
    expect(seasonalTag("Kain", "Muslim > Mukena", campaigns)).toBe("ramadan_lebaran");
    expect(seasonalTag("Kabel Charger", null, campaigns)).toBeNull();
  });
  it("counts days and decides which campaigns are near", () => {
    expect(daysUntil("2026-12-12", now)).toBe(6);
    expect(daysUntil("2026-12-01", now)).toBe(-5);
    expect(campaignIsNear(campaigns[0], now)).toBe(true); // running
    expect(campaignIsNear(campaigns[1], now)).toBe(true); // running
    expect(campaignIsNear(campaigns[2], now)).toBe(true); // starts in 35 days
    expect(campaignIsNear(campaigns[3], now)).toBe(false); // starts in ~190 days
  });
});

describe("parseImport", () => {
  const tiktok = {
    productId: "111",
    title: "Jas Hujan Ponco Anti Air",
    url: "https://shop.example/p/111",
    revenue: 4000,
    unitsSold: 1000,
    avgSellingPrice: 4,
    revenueGrowthPercent: 200,
    commissionRatePercent: 10,
    launchDate: "2026-11-15",
    categoryNames: ["Fashion", "Jas Hujan"],
    period: "last30Day",
    country: "ID",
  };

  it("normalises a TikTok Shop row (USD to IDR, monthly estimates, flags)", () => {
    const { rows, platform } = parseImport(JSON.stringify([tiktok]), ctx);
    expect(platform).toBe("tiktok");
    const row = rows[0];
    expect(row.price_idr).toBe(64_000);
    expect(row.sold_month_est).toBe(1000);
    expect(row.revenue_month_est_idr).toBe(64_000_000);
    expect(row.category).toBe("Olahraga & Outdoor › Pakaian Olahraga & Outdoor");
    expect(row.is_sweet_spot).toBe(true);
    expect(row.is_breakout).toBe(true);
    expect(row.seasonal_tag).toBe("musim_hujan");
    expect(row.is_risky).toBe(false);
  });

  it("normalises a Shopee row and keeps sales empty", () => {
    const shopee = { type: "product", itemId: "9", shopId: "7", title: "Kaos Polos", price: 45_000, originalPrice: 60_000, rating: 4.8, currency: "IDR", location: "Jakarta Barat", imageUrl: "https://img.example/a.jpg" };
    const { rows, platform } = parseImport(JSON.stringify({ items: [shopee] }), ctx);
    expect(platform).toBe("shopee");
    expect(rows[0].price_idr).toBe(45_000);
    expect(rows[0].sold_month_est).toBeNull();
    expect(rows[0].is_sweet_spot).toBe(false); // no sales data, so no "Siap Affiliate"
  });

  it("skips non-rupiah Shopee rows, duplicates and unknown shapes", () => {
    const sg = { itemId: "1", title: "Case", price: 10, currency: "SGD" };
    const dup = [tiktok, { ...tiktok }, sg, { foo: 1 }, null];
    const { rows, total, skipped } = parseImport(JSON.stringify(dup), ctx);
    expect(rows).toHaveLength(1);
    expect(total).toBe(5);
    expect(skipped).toBe(4);
  });

  it("reports readable errors", () => {
    expect(parseImport("not json", ctx).error).toMatch(/JSON/);
    expect(parseImport("{}", ctx).error).toMatch(/array/);
    expect(parseImport("[{\"a\":1}]", ctx).error).toMatch(/Tidak ada produk/);
  });
});

describe("TikTok Shop keyword search rows (lifetime sold)", () => {
  const search = { product_id: "555", title: "Payung Lipat Anti UV", price: 59_000, original_price: null, currency: "IDR", seller_id: "9", seller_name: "Toko Payung", rating: 4.9, review_count: null, sold_count: 120, main_image: "https://img.example/p.jpg", product_url: "https://www.tokopedia.com/x/y", category_path: [{ id: "63", name: "Otomotif" }, { id: "64", name: "Aksesoris" }], region: "ID", "_meta.status": "ok" };

  it("keeps the lifetime total, leaves monthly figures empty and still flags a sweet spot", () => {
    const { rows, platform } = parseImport(JSON.stringify([search]), ctx);
    expect(platform).toBe("tiktok");
    const row = rows[0];
    expect(row.sold_period).toBe(120);
    expect(row.sold_month_est).toBeNull();
    expect(row.revenue_month_est_idr).toBeNull();
    expect(row.category).toBe("Perlengkapan Rumah › Lain-lain Rumah Tangga");
    expect(row.shop_name).toBe("Toko Payung");
    expect(row.is_sweet_spot).toBe(true);
    expect(row.seasonal_tag).toBe("musim_hujan");
    expect(row.source).toBe("herus13/tiktok-shop-scraper");
    expect(row.raw).not.toHaveProperty("image_urls");
  });
  it("skips failed rows and non-rupiah rows", () => {
    const failed = { ...search, product_id: "1", "_meta.status": "failed" };
    const usd = { ...search, product_id: "2", currency: "$" };
    expect(parseImport(JSON.stringify([failed, usd]), ctx).rows).toHaveLength(0);
  });
  it("needs a minimum total sold when only a lifetime total exists", () => {
    expect(isSweetSpot({ priceIdr: 59_000, rating: 4.9, monthlySold: null, soldTotal: 19 })).toBe(false);
    expect(isSweetSpot({ priceIdr: 59_000, rating: 4.9, monthlySold: null, soldTotal: 20 })).toBe(true);
  });
});

describe("Shopee bracket rows (gio21/shopee-scraper)", () => {
  const row = { name: "Jas Hujan Stelan Tahan Air", price: 69379, priceMax: 76250, currency: "IDR", originalPrice: 125000, discountPercent: 44, isOnSale: true, historicalSoldEstimated: "50k+", reviewCount: 69953, rating: 4.77, shopName: "TOKOGNA", location: "Kab. Kebumen", itemId: 26114681552, shopId: 140064278, url: "https://shopee.co.id/x-i.1.2", images: ["https://img.example/a.jpg"] };

  it("reads numeric ids, the lower-bound sold bracket and a gallery image", () => {
    const { rows, platform } = parseImport(JSON.stringify([row]), ctx);
    expect(platform).toBe("shopee");
    const r = rows[0];
    expect(r.external_id).toBe("26114681552");
    expect(r.shop_id).toBe("140064278");
    expect(r.title).toBe("Jas Hujan Stelan Tahan Air");
    expect(r.sold_period).toBe(50_000);
    expect(r.sold_month_est).toBeNull();
    expect(r.image_url).toBe("https://img.example/a.jpg");
    expect(r.source).toBe("gio21/shopee-scraper");
    expect(r.seasonal_tag).toBe("musim_hujan");
    expect(r.raw).not.toHaveProperty("images");
  });
  it("turns brackets into lower bounds and ignores unusable ones", () => {
    expect(parseSoldBracket("500+")).toBe(500);
    expect(parseSoldBracket("1k+")).toBe(1000);
    expect(parseSoldBracket("2.5k+")).toBe(2500);
    expect(parseSoldBracket("1m+")).toBe(1_000_000);
    expect(parseSoldBracket("<100")).toBeNull();
    expect(parseSoldBracket("")).toBeNull();
    expect(parseSoldBracket(null)).toBeNull();
  });
});

describe("trendBadge and topCategory", () => {
  it("labels fast growers and steady sellers", () => {
    expect(trendBadge({ growth_percent: 80, sold_month_est: 10 })).toBe("Sedang naik");
    expect(trendBadge({ growth_percent: 5, sold_month_est: 500 })).toBe("Ramai dicari");
    expect(trendBadge({ growth_percent: null, sold_month_est: 20 })).toBeNull();
  });
  it("takes the first level of a category path", () => {
    expect(topCategory("Fashion › Jas Hujan")).toBe("Fashion");
    expect(topCategory(null)).toBe("Lainnya");
    expect(topCategory("")).toBe("Lainnya");
  });
});

describe("withSalesDelta (monthly rate from two lifetime totals)", () => {
  const ctx = { usdToIdr: 16000, campaigns: [], now: new Date("2026-12-08T00:00:00Z") };
  const seen = (sold: number) => fromTikTokSearch({ product_id: "1", title: "Rak sepatu", currency: "IDR", price: 50000, sold_count: sold, rating: 4.9, _meta: { status: "ok" } }, ctx)!;
  const base = seen(40);
  const twoDaysAgo = "2026-12-06T00:00:00Z";

  it("turns +30 sold over 2 days into 450/month and revenue from price", () => {
    const row = withSalesDelta(base, { sold_period: 10, sold_month_est: null, last_scraped_at: twoDaysAgo }, ctx);
    expect(row.sold_month_est).toBe(450);
    expect(row.revenue_month_est_idr).toBe(22_500_000);
    expect(row.growth_percent).toBeNull();
    expect(row.is_sweet_spot).toBe(true);
  });

  it("computes growth against the previous monthly rate", () => {
    const row = withSalesDelta(base, { sold_period: 10, sold_month_est: 150, last_scraped_at: twoDaysAgo }, ctx);
    expect(row.growth_percent).toBe(200);
    expect(row.breakout_score).toBeGreaterThan(40);
  });

  it("keeps the old estimate when scraped again too soon, and ignores counter resets", () => {
    expect(withSalesDelta(base, { sold_period: 30, sold_month_est: 500, last_scraped_at: "2026-12-07T23:00:00Z" }, ctx).sold_month_est).toBe(500);
    expect(withSalesDelta(base, { sold_period: 45, sold_month_est: null, last_scraped_at: twoDaysAgo }, ctx).sold_month_est).toBeNull();
  });

  it("never invents a figure from rounded or unchanged totals", () => {
    expect(withSalesDelta(seen(1000), { sold_period: 1000, sold_month_est: null, last_scraped_at: twoDaysAgo }, ctx).sold_month_est).toBeNull();
    expect(withSalesDelta(seen(250), { sold_period: 100, sold_month_est: null, last_scraped_at: twoDaysAgo }, ctx).sold_month_est).toBeNull();
    expect(withSalesDelta(base, { sold_period: 40, sold_month_est: null, last_scraped_at: twoDaysAgo }, ctx).sold_month_est).toBeNull();
  });

  it("does nothing for a product seen the first time", () => {
    expect(withSalesDelta(base, undefined, ctx)).toBe(base);
  });
});

describe("TikTok detail rows (devcake)", () => {
  const item = {
    product_id: "1729693885231367332",
    title: "Screamous Celana Cargo SIERA BLACK",
    currency: "IDR",
    price: 90985,
    original_price: 369752,
    rating: 4.8,
    review_count: 30475,
    sold_count: 240446,
    url: "https://shop-id.tokopedia.com/pdp/1729693885231367332",
    image_url: "https://p16-oec-sg.ibyteimg.com/tos-alisg-i-x-sg/abc.webp",
    seller: { seller_id: "7494695883200825508", name: "Screamous Clothing" },
    categories: [
      { category_name: "Bawahan Pria", level: 2 },
      { category_name: "Pakaian & Dalaman Pria", level: 1 },
    ],
    description: "panjang",
    variants: [{ sku: 1 }],
  };
  const parse = (extra: Record<string, unknown> = {}) => parseImport(JSON.stringify([{ ...item, ...extra }]), ctx).rows[0];

  it("keeps the exact total, the seller and TikTok's own category, and drops bulky fields", () => {
    const row = parse();
    expect(row).toMatchObject({ source: TIKTOK_DETAIL_SOURCE, external_id: item.product_id, sold_period: 240446, price_idr: 90985, shop_name: "Screamous Clothing", category: "Pakaian & Dalaman Pria › Bawahan Pria" });
    expect(row.raw).not.toHaveProperty("variants");
    expect(row.raw).not.toHaveProperty("description");
    expect(isRoundedTotal(row.source, row.sold_period)).toBe(false);
  });

  it("leaves a promo teaser price empty instead of ranking on it", () => {
    expect(parse({ price: 900, original_price: 99000, categories: undefined }).price_idr).toBeNull();
    expect(parse({ price: 6530, original_price: 41950 }).price_idr).toBeNull();
    expect(parse({ price: 27072, original_price: 132800 }).price_idr).toBe(27072);
  });

  it("gives the old search source the same id, taken from its link", () => {
    const old = fromTikTokSearch({ product_id: "100725084261", title: "Serum pria", sold_count: 10, product_url: "https://www.tokopedia.com/toko/serum-pria-1731871658462709125" }, ctx)!;
    expect(old.external_id).toBe("1731871658462709125");
  });

  it("estimates a monthly rate only between totals of the same scraper", () => {
    const later = { usdToIdr: 16000, campaigns: [], now: new Date("2027-01-07T00:00:00Z") };
    const row = parse();
    const prior = { sold_period: 240146, sold_month_est: null, last_scraped_at: "2026-12-08T00:00:00Z" };
    expect(withSalesDelta(row, { ...prior, source: TIKTOK_DETAIL_SOURCE }, later).sold_month_est).toBe(300);
    expect(withSalesDelta(row, { ...prior, source: "herus13/tiktok-shop-scraper" }, later).sold_month_est).toBeNull();
  });
});

describe("stableImageUrl", () => {
  it("swaps an expiring signed TikTok image for the public address", () => {
    expect(stableImageUrl("https://p19-images-sign-sg.tokopedia-static.net/tos-alisg-i-x-sg/abc~tplv-x-white-pad-v1:200:200.jpeg?x-expires=1&x-signature=z")).toBe(
      "https://p16-oec-sg.ibyteimg.com/tos-alisg-i-x-sg/abc~tplv-x-white-pad-v1:400:400.jpeg",
    );
  });

  it("leaves other images alone", () => {
    expect(stableImageUrl("https://cf.shopee.com.br/file/abc")).toBe("https://cf.shopee.com.br/file/abc");
    expect(stableImageUrl(null)).toBeNull();
  });
});

describe("isJunkListing", () => {
  it("flags placeholders, free-gift add-ons and sentinel prices", () => {
    expect(isJunkListing("[GIFT - DO NOT BUY] PAYUNG LIPAT UV *random color", 950000)).toBe(true);
    expect(isJunkListing("Free Gift Teh Jawa Kalender 2027 Minimal Belanja 150rb", 999999)).toBe(true);
    expect(isJunkListing("Rak sepatu susun", 500)).toBe(true);
    expect(isJunkListing("Rak sepatu susun", 9_999_999)).toBe(true);
  });
  it("keeps real products, including ones that mention gifts or bonuses", () => {
    expect(isJunkListing("[GRATIS HIASAN NATAL + KARTU UCAPAN] HOMESTUFF Mug Keramik Natal", 55000)).toBe(false);
    expect(isJunkListing("Bonus Pouch Jas Hujan Raincoat Dewasa", 100000)).toBe(false);
    expect(isJunkListing("Hampers Cewek Premium Kado Ulang Tahun", 169000)).toBe(false);
    expect(isJunkListing("Botol minum", null)).toBe(false);
  });
  it("is applied by parseImport", () => {
    const parsed = parseImport(JSON.stringify([{ product_id: "9", title: "[GIFT - DO NOT BUY] Payung", currency: "IDR", price: 950000, sold_count: 500, _meta: { status: "ok" } }]), { usdToIdr: 16000, campaigns: [] });
    expect(parsed.rows).toHaveLength(0);
  });
});

describe("categories (TikTok Shop Indonesia tree)", () => {
  const cases: [string, string][] = [
    ["Jas Hujan Pria Wanita Setelan Celana PVC Anti Rembes", "Olahraga & Outdoor › Pakaian Olahraga & Outdoor"],
    ["Asadtsu Celana Jas Hujan Saja", "Olahraga & Outdoor › Pakaian Olahraga & Outdoor"],
    ["Payung Lipat Otomatis Anti UV", "Perlengkapan Rumah › Lain-lain Rumah Tangga"],
    ["Verturewire Rak Payung Besi Model Bulat", "Perlengkapan Rumah › Organizer Rumah"],
    ["Kalender Meja 2027 Aesthetic", "Komputer & Peralatan Kantor › Alat Tulis & Perlengkapan Kantor"],
    ["Tas Selempang Wanita Mini Sling Bag", "Tas & Koper › Tas Wanita"],
    ["Tas Selempang Pria Waist bag", "Tas & Koper › Tas Pria"],
    ["Martinversa Tas Laptop 14 Inchi Pria Wanita", "Tas & Koper › Tas Fungsional"],
    ["Celana Dalam Wanita Katun Set 3pcs", "Pakaian & Dalaman Wanita › Pakaian Dalam Wanita"],
    ["Rok Plisket Wanita Panjang", "Pakaian & Dalaman Wanita › Bawahan Wanita"],
    ["Celana Chino Pria Slimfit", "Pakaian & Dalaman Pria › Bawahan Pria"],
    ["Kemeja Oversize Wanita Polos", "Pakaian & Dalaman Wanita › Atasan Wanita"],
    ["Kaos Kaki Pria Katun Panjang", "Pakaian & Dalaman Pria › Pakaian Dalam & Kaus Kaki Pria"],
    ["Sepatu Sneakers Pria Putih", "Sepatu › Sepatu Pria"],
    ["Baju Setelan Anak Laki-laki Kaos Celana", "Fashion Anak › Pakaian Anak Laki-laki"],
    ["Gamis Syari Wanita Set", "Fashion Muslim › Pakaian Muslim Wanita"],
    ["Serum Niacinamide 10% Brightening 20ml", "Kecantikan & Perawatan Pribadi › Skincare"],
    ["MS Glow For Men Skincare Paket Complete", "Kecantikan & Perawatan Pribadi › Perawatan Pria"],
    ["Hampers Natal Parcel Kado Premium", "Perlengkapan Rumah › Perlengkapan Pesta & Perayaan"],
    ["Vixplorn Set Sendok Garpu Natal Stainless", "Perlengkapan Dapur › Alat Makan & Peralatan Meja"],
    ["[GRATIS HIASAN NATAL] HOMESTUFF Mug Keramik Natal", "Perlengkapan Dapur › Peralatan Minum"],
    ["Tudung Saji Lipat Anti Lalat", "Perlengkapan Dapur › Alat & Gadget Dapur"],
    ["Toples Karakter Natal 3D Toples Permen Cokelat Hampers", "Perlengkapan Dapur › Alat & Gadget Dapur"],
    ["Mainan Kucing Bola Berbulu", "Perlengkapan Hewan Peliharaan › Aksesoris Anjing & Kucing"],
    ["Autocover Cover Mobil FORTUNER Body Car", "Otomotif & Motor › Aksesoris Eksterior Mobil"],
    ["(Promo Special) Goto Payung Lipat Polos Anti UV", "Perlengkapan Rumah › Lain-lain Rumah Tangga"],
    ["Kahf Bright Fresh Sunscreen Serum SPF 50", "Kecantikan & Perawatan Pribadi › Skincare"],
  ];
  it.each(cases)("%s -> %s", (title, expected) => expect(classifyTitle(title)).toBe(expected));

  it("copies TikTok Shop's tree: 28 tops, every title result exists in it", () => {
    expect(CATEGORY_TOPS).toHaveLength(28);
    for (const [title] of cases) {
      const [top, sub] = (classifyTitle(title) ?? "").split(" › ");
      expect(CATEGORY_TOPS).toContain(top);
      expect(subsOf(top)).toContain(sub);
    }
  });
  it("falls back to the source's top level, then null", () => {
    expect(categorize("Xyzzy Foobar", "Rumah Tangga › Apapun")).toBe("Perlengkapan Rumah");
    expect(categorize("Xyzzy Foobar", null)).toBeNull();
  });
  it("splits levels", () => {
    expect(subCategory("Pakaian & Dalaman Wanita › Bawahan Wanita")).toBe("Bawahan Wanita");
    expect(subCategory("Pakaian & Dalaman Wanita")).toBeNull();
  });
  it("is applied by parseImport (Shopee has no source category)", () => {
    const parsed = parseImport(JSON.stringify([{ itemId: 5, name: "Rok Plisket Wanita", price: 60000, currency: "IDR", historicalSoldEstimated: "1k+" }]), { usdToIdr: 16000, campaigns: [] });
    expect(parsed.rows[0].category).toBe("Pakaian & Dalaman Wanita › Bawahan Wanita");
  });
});
