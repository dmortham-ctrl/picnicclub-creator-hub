/**
 * Own two-level category tree ("Fashion Wanita › Celana"), decided from the product title.
 * Why: TikTok Shop search only returns one level and often the wrong one (jas hujan under "Otomotif",
 * payung under "Rumah Tangga"), and Shopee returns none. Rules are checked top to bottom, first match wins,
 * so specific things (kalender, hampers, jas hujan) come before generic ones (tas, rak).
 * Stored as "Top › Sub" in research_products.category; the UI reads both levels from that string.
 */

type Rule = { top: string; sub: string; any: RegExp; not?: RegExp };

const GENDER_PRIA = /\b(pria|cowok|laki[- ]?laki|men'?s?|man)\b/i;
const GENDER_WANITA = /\b(wanita|cewek|perempuan|women'?s?|ladies|lady|girl)\b/i;
const KIDS = /\b(anak|bayi|baby|kids?|balita|newborn|toddler)\b/i;

const r = (pattern: string) => new RegExp(pattern, "i");

/** Ordered rules. "Fashion" is resolved to Wanita / Pria below. */
const RULES: Rule[] = [
  // Specific product types first
  { top: "Office & Stationery", sub: "Kalender", any: r("\\b(kalender|calendar)\\b") },
  { top: "Office & Stationery", sub: "Planner & Agenda", any: r("\\b(planner|agenda|perencana|diary|jurnal|buku catatan|notebook)\\b") },
  { top: "Jas Hujan & Payung", sub: "Jas Hujan", any: r("jas hujan|mantel hujan|raincoat|rain ?suit|\\bpon[c]?ho\\b|rain coat|celana jas hujan") },
  { top: "Jas Hujan & Payung", sub: "Payung", any: r("\\b(payung|umbrella)\\b"), not: r("\\b(rak|tempat|stand|holder|gantungan)\\s+payung|tudung saji|food cover|penutup makanan") },
  { top: "Elektronik", sub: "Komputer & Laptop", any: r("laptop|\\bmouse\\b|keyboard|webcam|flashdisk|mousepad|monitor|\\bssd\\b") },
  { top: "Fashion", sub: "Tas", any: r("\\btas\\b|slingbag|sling bag|handbag|hand bag|hangbag|tote ?bag|ransel|backpack|waist ?bag|shoulder ?bag|clutch|dompet"), not: r("laptop|hampers?|parcel|kalender|payung") },
  { top: "Perlengkapan Pesta", sub: "Kemasan", any: r("box dus|dus kue|kotak kue|kemasan|packaging|paper bag|kotak kado") },
  { top: "Perlengkapan Pesta", sub: "Hampers & Kado", any: r("hampers?|parcel|parsel|gift ?(set|box)|bingkisan") },
  { top: "Kecantikan", sub: "Skincare", any: r("serum|skincare|moisturi[sz]er|pelembab|toner|sunscreen|sunblock|facial wash|face wash|sabun wajah|essence|peeling|masker wajah|niacinamide|cream (siang|malam)|krim|jerawat|brightening|wajah|night cream|day cream|acne") },
  { top: "Kecantikan", sub: "Makeup", any: r("makeup|make up|lipstik|lip ?(tint|cream|balm|gloss|serum)|cushion|foundation|bedak|maskara|mascara|eyeliner|eyeshadow|blush|concealer|kutek") },
  { top: "Kecantikan", sub: "Rambut & Tubuh", any: r("shampo|sampo|conditioner|hair ?(mask|oil|serum|vitamin)|body ?(lotion|wash|scrub|mist)|sabun mandi|deodorant|parfum|perfume") },
  { top: "Kesehatan", sub: "Vitamin & Suplemen", any: r("vitamin|suplemen|multivitamin|madu|kapsul|herbal|jahe merah") },
  { top: "Kesehatan", sub: "Alat Kesehatan", any: r("masker medis|termometer|tensimeter|oximeter|plester|hand sanitizer|minyak angin|koyo|balsem|obat") },
  { top: "Fashion Anak & Bayi", sub: "Pakaian Anak", any: r("\\b(baju|setelan|stelan|kaos|dress|celana|rok|piyama|romper|jumper|kemeja|jaket|sweater|hoodie)\\b") },
  // Kids/baby: only counts when a kids word is present (checked in matchRule)
  { top: "Fashion Anak & Bayi", sub: "Perlengkapan Bayi", any: r("newborn|bayi|baby|popok|diaper|stroller|botol susu|gendongan|bedong|dot bayi") },
  { top: "Elektronik", sub: "Aksesoris HP", any: r("\\b(casing|case hp|charger|kabel data|earphone|headset|tws|powerbank|holder hp|tripod|ring light|tempered glass)\\b") },
  { top: "Elektronik", sub: "Peralatan Elektronik", any: r("\\b(kipas|setrika|speaker|stopkontak|terminal listrik|lampu senter|senter|baterai|jam digital|humidifier|diffuser)\\b") },
  { top: "Olahraga & Outdoor", sub: "Outdoor & Camping", any: r("camping|tenda|hiking|carrier|pendaki|gunung|survive|sleeping bag|hipotermia|outdoor|trekking") },
  { top: "Olahraga & Outdoor", sub: "Fitness", any: r("yoga|dumbbell|resistance band|jump rope|skipping|gym|raket|bulutangkis|sepak bola|bola basket|matras") },
  { top: "Mainan & Hobi", sub: "Mainan", any: r("mainan|bricks|lego|boneka|puzzle|action figure|slime|squishy|pop it") },
  { top: "Mainan & Hobi", sub: "Hobi & Kerajinan", any: r("kerajinan|craft|\\bdiy\\b|cat air|kuas|rajut|benang|pancing|diamond painting") },
  { top: "Otomotif", sub: "Cover & Pelindung", any: r("cover (mobil|motor|sepeda motor)|body cover|sarung (motor|mobil|jok)|pelindung (motor|mobil)") },
  { top: "Otomotif", sub: "Helm & Safety", any: r("\\bhelm\\b|reflektif|rompi safety|segitiga pengaman") },
  { top: "Otomotif", sub: "Aksesoris", any: r("spion|wiper|jok mobil|stiker (mobil|motor)|karpet mobil|parfum mobil|holder (motor|mobil)|\\b(oli|aki)\\b") },
  { top: "Pertukangan", sub: "Perkakas", any: r("\\b(bor|obeng|tang|kunci pas|gerinda|meteran|palu|baut|lem (kayu|fox|epoxy)|cat tembok|tangga|solder|gergaji)\\b") },
  { top: "Hewan Peliharaan", sub: "Perlengkapan Hewan", any: r("kucing|anjing|\\bpet\\b|aquarium|akuarium|hamster|kandang") },
  { top: "Makanan & Minuman", sub: "Camilan", any: r("snack|camilan|keripik|cokelat|coklat|permen|biskuit|kurma|kue kering") },
  { top: "Makanan & Minuman", sub: "Minuman", any: r("\\b(kopi|teh|sirup|susu|jus|boba)\\b") },

  // Kitchen and home, before generic Natal decoration so a "toples natal" stays a toples
  { top: "Dapur", sub: "Toples & Wadah", any: r("toples|wadah|container|lunch ?box|kotak makan|tempat makan|tupperware") },
  { top: "Dapur", sub: "Alat Makan & Minum", any: r("\\b(sendok|garpu|piring|mangkok|gelas|cangkir|mug|tumbler|sedotan)\\b|botol minum|alat makan") },
  { top: "Dapur", sub: "Alat Masak", any: r("tudung saji|panci|wajan|teflon|spatula|pisau|talenan|rice cooker|air fryer|blender|saringan|food cover|penutup makanan") },
  { top: "Rumah Tangga", sub: "Organizer & Penyimpanan", any: r("\\b(rak|organizer|laci|keranjang|lemari|gantungan|hanger|tempat (sepatu|bumbu|payung|sampah|handuk))\\b|storage") },
  { top: "Rumah Tangga", sub: "Kebersihan", any: r("\\b(sapu|pel|lap|deterjen|pembersih|sikat|tempat sampah|kain lap|pewangi|sabun cuci|spons)\\b") },
  { top: "Rumah Tangga", sub: "Dekorasi & Lampu", any: r("lampu|\\bled\\b|dekorasi|hiasan|\\bvas\\b|jam dinding|lilin|poster|stiker dinding|hiasan dinding") },
  { top: "Rumah Tangga", sub: "Perlengkapan Tidur", any: r("bantal|selimut|sprei|seprai|kasur|guling|bedcover") },
  { top: "Rumah Tangga", sub: "Kamar Mandi", any: r("handuk|gayung|\\bember\\b|shower|gantungan handuk") },
  { top: "Perlengkapan Pesta", sub: "Hampers & Kado", any: r("kado|hadiah|souvenir") },
  { top: "Perlengkapan Pesta", sub: "Dekorasi Natal & Pesta", any: r("natal|christmas|xmas|santa|pohon natal|balon|banner|ulang tahun|imlek") },

  // Fashion last: generic words like "tas" and "baju" must not steal the specific ones above
  { top: "Fashion", sub: "Pakaian Dalam", any: r("celana dalam|\\bcd\\b|\\bbra\\b|\\bbh\\b|underwear|boxer|pakaian dalam|kaos dalam|sport bra") },
  { top: "Fashion", sub: "Hijab & Muslim", any: r("hijab|jilbab|pashmina|kerudung|bergo|mukena|gamis|abaya|koko|sarung\\b|peci") },
  { top: "Fashion", sub: "Dress", any: r("\\bdress\\b|daster|midi dress|jumpsuit") },
  { top: "Fashion", sub: "Rok", any: r("\\brok\\b|skirt") },
  { top: "Fashion", sub: "Celana", any: r("\\b(celana|jeans|legging|kulot|jogger|cargo|short|shorts)\\b") },
  { top: "Fashion", sub: "Atasan", any: r("atasan|kaos|kemeja|blouse|blus|tunik|kardigan|cardigan|sweater|hoodie|jaket|crop top|tank ?top|polo|outer|vest|baju") },
  { top: "Fashion", sub: "Sepatu & Sandal", any: r("sepatu|sandal|sneakers?|flat ?shoes|heels|slip ?on|wedges|sendal|kaos kaki") },
  { top: "Fashion", sub: "Aksesoris", any: r("kacamata|jam tangan|kalung|gelang|anting|cincin|ikat rambut|jepit|bando|topi|scarf|syal|ikat pinggang|sabuk") },
];

const KIDS_CLOTHING = /\b(baju|setelan|stelan|kaos|dress|celana|rok|piyama|romper|jumper|kemeja|jaket|sweater|hoodie)\b/i;

function genderTop(title: string): "Fashion Wanita" | "Fashion Pria" {
  return GENDER_PRIA.test(title) && !GENDER_WANITA.test(title) ? "Fashion Pria" : "Fashion Wanita";
}

/** Top-level names of the tree, for tests and docs. */
export const CATEGORY_TOPS = [...new Set(RULES.map((rule) => (rule.top === "Fashion" ? "Fashion Wanita" : rule.top))), "Fashion Pria"];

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
    if (rule.top === "Fashion Anak & Bayi") {
      // Only for things that are really for kids: a kids word must be present (and clothing for "Pakaian Anak").
      if (!KIDS.test(title)) continue;
      if (rule.sub === "Pakaian Anak" && !KIDS_CLOTHING.test(title)) continue;
    }
    if (best === null || match.index < best.at) best = { at: match.index, rule };
  }
  if (!best) return null;
  const top = best.rule.top === "Fashion" ? genderTop(title) : best.rule.top;
  return `${top} › ${best.rule.sub}`;
}

/**
 * Category to store: our tree when a rule matches, otherwise whatever the source gave (kept as its top level),
 * otherwise null ("Lainnya").
 */
export function categorize(title: string, sourceCategory: string | null): string | null {
  return classifyTitle(title) ?? (sourceCategory ? sourceCategory.split("›")[0].trim() || null : null);
}

/** "Fashion Wanita › Celana" -> "Celana"; null when the category has only one level. */
export function subCategory(category: string | null): string | null {
  const parts = category?.split("›").map((part) => part.trim()).filter(Boolean) ?? [];
  return parts.length > 1 ? parts[1] : null;
}
