/**
 * Category tree for Riset Produk. Level 1 copies TrendHunter's 16 categories (same names, same order);
 * level 2 is our own, decided from the product title ("Pakaian Wanita › Celana").
 * Why not use the source's category: TikTok Shop search returns one (often wrong) level
 * (jas hujan under "Otomotif") and Shopee returns none.
 * Stored as "Top › Sub" in research_products.category; the UI reads both levels from that string.
 */

export const CATEGORY_TOPS = [
  "Kecantikan & Perawatan Diri",
  "Fashion Muslim",
  "Pakaian Wanita",
  "Pakaian Pria",
  "Tas, Koper & Aksesoris Fashion",
  "Sepatu & Alas Kaki",
  "Telepon & Elektronik",
  "Komputer, Laptop & Gaming",
  "Peralatan Rumah Tangga",
  "Perlengkapan Rumah & Dapur",
  "Makanan & Minuman",
  "Kesehatan & Suplemen",
  "Ibu, Bayi & Anak",
  "Olahraga & Outdoor",
  "Otomotif & Aksesoris Motor/Mobil",
  "Koleksi, Hobi & Hewan Peliharaan",
] as const;

/** "Pakaian" = Wanita or Pria depending on the title (default Wanita). */
const PAKAIAN = "Pakaian";

type Rule = { top: string; sub: string; any: RegExp; not?: RegExp };

const GENDER_PRIA = /\b(pria|cowok|laki[- ]?laki|men'?s?|man)\b/i;
const GENDER_WANITA = /\b(wanita|cewek|perempuan|women'?s?|ladies|lady|girl)\b/i;
const KIDS = /\b(anak|bayi|baby|kids?|balita|newborn|toddler)\b/i;
const KIDS_CLOTHING = /\b(baju|setelan|stelan|kaos|dress|celana|rok|piyama|romper|jumper|kemeja|jaket|sweater|hoodie)\b/i;

const r = (pattern: string) => new RegExp(pattern, "i");

const HOME = "Peralatan Rumah Tangga";
const KITCHEN = "Perlengkapan Rumah & Dapur";
const HOBBY = "Koleksi, Hobi & Hewan Peliharaan";
const KIDS_TOP = "Ibu, Bayi & Anak";

/** Ordered rules. When two match at the same place in the title, the earlier rule wins. */
const RULES: Rule[] = [
  { top: HOBBY, sub: "Kalender", any: r("\\b(kalender|calendar)\\b") },
  { top: HOBBY, sub: "Planner & Agenda", any: r("\\b(planner|agenda|perencana|diary|jurnal|buku catatan|notebook)\\b") },
  { top: HOME, sub: "Jas Hujan", any: r("jas hujan|mantel hujan|raincoat|rain ?suit|\\bpon[c]?ho\\b|rain coat|celana jas hujan") },
  { top: HOME, sub: "Payung", any: r("\\b(payung|umbrella)\\b"), not: r("\\b(rak|tempat|stand|holder|gantungan)\\s+payung|tudung saji|food cover|penutup makanan") },
  { top: "Komputer, Laptop & Gaming", sub: "Laptop & Komputer", any: r("laptop|\\bmouse\\b|keyboard|webcam|flashdisk|mousepad|monitor|\\bssd\\b") },
  { top: "Komputer, Laptop & Gaming", sub: "Gaming", any: r("gaming|joystick|gamepad|konsol|\\bps[45]\\b|nintendo") },
  { top: "Tas, Koper & Aksesoris Fashion", sub: "Tas", any: r("\\btas\\b|slingbag|sling bag|handbag|hand bag|hangbag|tote ?bag|ransel|backpack|waist ?bag|shoulder ?bag|clutch|dompet"), not: r("laptop|hampers?|parcel|kalender|payung") },
  { top: "Tas, Koper & Aksesoris Fashion", sub: "Koper", any: r("\\bkoper\\b|luggage|travel bag") },
  { top: KITCHEN, sub: "Kemasan", any: r("box dus|dus kue|kotak kue|kemasan|packaging|paper bag|kotak kado") },
  { top: KITCHEN, sub: "Hampers & Kado", any: r("hampers?|parcel|parsel|gift ?(set|box)|bingkisan") },
  { top: "Kecantikan & Perawatan Diri", sub: "Skincare", any: r("serum|skincare|moisturi[sz]er|pelembab|toner|sunscreen|sunblock|facial wash|face wash|sabun wajah|essence|peeling|masker wajah|niacinamide|cream (siang|malam)|krim|jerawat|brightening|wajah|night cream|day cream|acne") },
  { top: "Kecantikan & Perawatan Diri", sub: "Makeup", any: r("makeup|make up|lipstik|lip ?(tint|cream|balm|gloss|serum)|cushion|foundation|bedak|maskara|mascara|eyeliner|eyeshadow|blush|concealer|kutek") },
  { top: "Kecantikan & Perawatan Diri", sub: "Rambut & Tubuh", any: r("shampo|sampo|conditioner|hair ?(mask|oil|serum|vitamin)|body ?(lotion|wash|scrub|mist)|sabun mandi|deodorant|parfum|perfume") },
  { top: "Kesehatan & Suplemen", sub: "Vitamin & Suplemen", any: r("vitamin|suplemen|multivitamin|madu|kapsul|herbal|jahe merah") },
  { top: "Kesehatan & Suplemen", sub: "Alat Kesehatan", any: r("masker medis|termometer|tensimeter|oximeter|plester|hand sanitizer|minyak angin|koyo|balsem|obat") },
  { top: KIDS_TOP, sub: "Pakaian Anak", any: r("\\b(baju|setelan|stelan|kaos|dress|celana|rok|piyama|romper|jumper|kemeja|jaket|sweater|hoodie)\\b") },
  { top: KIDS_TOP, sub: "Perlengkapan Bayi", any: r("newborn|bayi|baby|popok|diaper|stroller|botol susu|gendongan|bedong|dot bayi") },
  { top: "Telepon & Elektronik", sub: "Aksesoris HP", any: r("\\b(casing|case hp|charger|kabel data|earphone|headset|tws|powerbank|holder hp|tripod|ring light|tempered glass)\\b") },
  { top: "Telepon & Elektronik", sub: "Peralatan Elektronik", any: r("\\b(kipas|setrika|speaker|stopkontak|terminal listrik|lampu senter|senter|baterai|jam digital|humidifier|diffuser)\\b") },
  { top: "Olahraga & Outdoor", sub: "Outdoor & Camping", any: r("camping|\\btenda\\b|hiking|\\bcarrier\\b|pendaki|\\bgunung\\b|survive|sleeping bag|hipotermia|trekking") },
  { top: "Olahraga & Outdoor", sub: "Fitness", any: r("yoga|dumbbell|resistance band|jump rope|skipping|gym|raket|bulutangkis|sepak bola|bola basket|matras") },
  { top: HOBBY, sub: "Mainan", any: r("mainan|bricks|lego|boneka|puzzle|action figure|slime|squishy|pop it") },
  { top: HOBBY, sub: "Hobi & Kerajinan", any: r("kerajinan|\\bcraft\\b|\\bdiy\\b|cat air|\\bkuas\\b|rajut|benang|pancing|diamond painting") },
  { top: HOBBY, sub: "Perlengkapan Hewan", any: r("kucing|anjing|\\bpet\\b|aquarium|akuarium|hamster|kandang") },
  { top: "Otomotif & Aksesoris Motor/Mobil", sub: "Cover & Pelindung", any: r("cover (mobil|motor|sepeda motor)|body cover|sarung (motor|mobil|jok)|pelindung (motor|mobil)") },
  { top: "Otomotif & Aksesoris Motor/Mobil", sub: "Helm & Safety", any: r("\\bhelm\\b|reflektif|rompi safety|segitiga pengaman") },
  { top: "Otomotif & Aksesoris Motor/Mobil", sub: "Aksesoris", any: r("spion|wiper|jok mobil|stiker (mobil|motor)|karpet mobil|parfum mobil|holder (motor|mobil)|\\b(oli|aki)\\b") },
  { top: HOME, sub: "Perkakas", any: r("\\b(bor|obeng|tang|kunci pas|gerinda|meteran|palu|baut|lem (kayu|fox|epoxy)|cat tembok|tangga|solder|gergaji)\\b") },
  { top: "Makanan & Minuman", sub: "Camilan", any: r("snack|camilan|keripik|cokelat|coklat|permen|biskuit|kurma|kue kering") },
  { top: "Makanan & Minuman", sub: "Minuman", any: r("\\b(kopi|teh|sirup|susu|jus|boba)\\b") },

  // Kitchen and home, before generic Natal decoration so a "toples natal" stays a toples
  { top: KITCHEN, sub: "Toples & Wadah", any: r("toples|wadah|container|lunch ?box|kotak makan|tempat makan|tupperware") },
  { top: KITCHEN, sub: "Alat Makan & Minum", any: r("\\b(sendok|garpu|piring|mangkok|gelas|cangkir|mug|tumbler|sedotan)\\b|botol minum|alat makan") },
  { top: KITCHEN, sub: "Alat Masak", any: r("tudung saji|panci|wajan|teflon|spatula|pisau|talenan|rice cooker|air fryer|blender|saringan|food cover|penutup makanan") },
  { top: HOME, sub: "Organizer & Penyimpanan", any: r("\\b(rak|organizer|laci|keranjang|lemari|gantungan|hanger|tempat (sepatu|bumbu|payung|sampah|handuk))\\b|storage") },
  { top: HOME, sub: "Kebersihan", any: r("\\b(sapu|pel|lap|deterjen|pembersih|sikat|tempat sampah|kain lap|pewangi|sabun cuci|spons)\\b") },
  { top: KITCHEN, sub: "Dekorasi & Lampu", any: r("lampu|\\bled\\b|dekorasi|hiasan|\\bvas\\b|jam dinding|lilin|poster|stiker dinding|hiasan dinding") },
  { top: HOME, sub: "Perlengkapan Tidur", any: r("bantal|selimut|sprei|seprai|kasur|guling|bedcover") },
  { top: HOME, sub: "Kamar Mandi", any: r("handuk|gayung|\\bember\\b|shower|gantungan handuk") },
  { top: KITCHEN, sub: "Hampers & Kado", any: r("kado|hadiah|souvenir") },
  { top: KITCHEN, sub: "Dekorasi Natal & Pesta", any: r("natal|christmas|xmas|santa|pohon natal|balon|banner|ulang tahun|imlek") },

  // Fashion last: generic words like "tas" and "baju" must not steal the specific ones above
  { top: PAKAIAN, sub: "Pakaian Dalam", any: r("celana dalam|\\bcd\\b|\\bbra\\b|\\bbh\\b|underwear|boxer|pakaian dalam|kaos dalam|sport bra") },
  { top: "Fashion Muslim", sub: "Hijab & Kerudung", any: r("\\b(hijab|jilbab|pashmina|kerudung|bergo)\\b") },
  { top: "Fashion Muslim", sub: "Busana Muslim", any: r("\\b(mukena|gamis|abaya|koko|sarung|peci)\\b|baju muslim") },
  { top: "Sepatu & Alas Kaki", sub: "Kaos Kaki", any: r("kaos kaki") },
  { top: PAKAIAN, sub: "Dress", any: r("\\bdress\\b|daster|midi dress|jumpsuit") },
  { top: PAKAIAN, sub: "Rok", any: r("\\brok\\b|skirt") },
  { top: PAKAIAN, sub: "Celana", any: r("\\b(celana|jeans|legging|kulot|jogger|cargo|short|shorts)\\b") },
  { top: PAKAIAN, sub: "Atasan", any: r("\\b(atasan|kaos|kemeja|blouse|blus|tunik|kardigan|cardigan|sweater|hoodie|jaket|crop top|tank ?top|polo|outer|vest|baju)\\b") },
  { top: "Sepatu & Alas Kaki", sub: "Sepatu", any: r("sepatu|sneakers?|flat ?shoes|heels|slip ?on|wedges") },
  { top: "Sepatu & Alas Kaki", sub: "Sandal", any: r("sandal|sendal|selop") },
  { top: "Tas, Koper & Aksesoris Fashion", sub: "Aksesoris", any: r("kacamata|jam tangan|kalung|gelang|anting|cincin|ikat rambut|jepit|bando|topi|scarf|syal|ikat pinggang|sabuk") },
];

/** Source categories (Tokopedia-style) mapped onto the 16, used only when no title rule matches. */
const SOURCE_TO_TOP: Record<string, string> = {
  "fashion wanita": "Pakaian Wanita",
  "fashion pria": "Pakaian Pria",
  "fashion muslim": "Fashion Muslim",
  "fashion anak & bayi": KIDS_TOP,
  "office & stationery": HOBBY,
  buku: HOBBY,
  "mainan & hobi": HOBBY,
  "rumah tangga": HOME,
  pertukangan: HOME,
  dapur: KITCHEN,
  "perlengkapan pesta": KITCHEN,
  kecantikan: "Kecantikan & Perawatan Diri",
  kesehatan: "Kesehatan & Suplemen",
  otomotif: "Otomotif & Aksesoris Motor/Mobil",
  olahraga: "Olahraga & Outdoor",
  elektronik: "Telepon & Elektronik",
  "komputer & laptop": "Komputer, Laptop & Gaming",
  "makanan & minuman": "Makanan & Minuman",
};

function pakaianTop(title: string): "Pakaian Wanita" | "Pakaian Pria" {
  return GENDER_PRIA.test(title) && !GENDER_WANITA.test(title) ? "Pakaian Pria" : "Pakaian Wanita";
}

/**
 * "Top › Sub" for a product title, or null when no rule matches.
 * Sellers stuff titles with trailing keywords ("... Hampers Natal Kado Souvenir"), while the product itself is named
 * first ("Toples Karakter Natal ..."). So the rule matching EARLIEST in the title wins; rule order breaks ties.
 */
export function classifyTitle(title: string): string | null {
  let best: { at: number; rule: Rule } | null = null;
  for (const rule of RULES) {
    const match = rule.any.exec(title);
    if (!match || (rule.not && rule.not.test(title))) continue;
    if (rule.top === KIDS_TOP) {
      // Only for things that are really for kids: a kids word must be present (and clothing for "Pakaian Anak").
      if (!KIDS.test(title)) continue;
      if (rule.sub === "Pakaian Anak" && !KIDS_CLOTHING.test(title)) continue;
    }
    if (best === null || match.index < best.at) best = { at: match.index, rule };
  }
  if (!best) return null;
  const top = best.rule.top === PAKAIAN ? pakaianTop(title) : best.rule.top;
  return `${top} › ${best.rule.sub}`;
}

/**
 * Category to store: our tree when a rule matches, otherwise the source's top level mapped onto the 16,
 * otherwise null ("Lainnya").
 */
export function categorize(title: string, sourceCategory: string | null): string | null {
  const matched = classifyTitle(title);
  if (matched) return matched;
  const source = sourceCategory?.split("›")[0].trim() ?? "";
  if ((CATEGORY_TOPS as readonly string[]).includes(source)) return source;
  return SOURCE_TO_TOP[source.toLowerCase()] ?? null;
}

/** "Pakaian Wanita › Celana" -> "Celana"; null when the category has only one level. */
export function subCategory(category: string | null): string | null {
  const parts = category?.split("›").map((part) => part.trim()).filter(Boolean) ?? [];
  return parts.length > 1 ? parts[1] : null;
}
