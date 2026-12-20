/**
 * Members type their niche by hand ("FASHION", "Home living & Fashion", "Produk random"...), which gives dozens of
 * spellings. The catalog filters on this short fixed list instead; the first rule that matches wins.
 */
export const NICHES = ["Fashion", "Elektronik & Gadget", "Home Living", "Makanan & Minuman", "Kecantikan", "Kesehatan", "Ibu & Anak", "Otomotif", "Olahraga & Outdoor", "Lainnya"] as const;
export type Niche = (typeof NICHES)[number];

const RULES: [RegExp, Niche][] = [
  [/fashion|daleman|celana|baju|outfit|hijab|busana/i, "Fashion"],
  [/elektronik|eletronik|electronic|gadget|3c|technology|tech\b/i, "Elektronik & Gadget"],
  [/home|rumah|perabot|dapur|kitchen|perlengkapan/i, "Home Living"],
  [/food|makan|minum|beverage|drink|snack|stationary/i, "Makanan & Minuman"],
  [/beauty|kecantikan|skincare/i, "Kecantikan"],
  [/kesehatan|health|herbal/i, "Kesehatan"],
  [/mom|baby|bayi|ibu|anak/i, "Ibu & Anak"],
  [/otomotif|automotive|motor|mobil/i, "Otomotif"],
  [/sport|olahraga|outdoor/i, "Olahraga & Outdoor"],
];

export function nicheOf(category: string | null | undefined): Niche {
  const text = (category ?? "").trim();
  for (const [pattern, niche] of RULES) if (pattern.test(text)) return niche;
  return "Lainnya";
}
