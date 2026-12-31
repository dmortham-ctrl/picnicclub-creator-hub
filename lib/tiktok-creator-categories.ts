// Safe to use in the browser: no server code here.

/** Category ids seen in TikTok's answers; the others are looked up with DISCOVERY_KEYWORDS. */
export const KNOWN_CATEGORY_IDS: Record<string, string> = { "Computers & Office Equipment": "601755" };

/** The API has no category list for creators, so a category's id is read from products found by these words. */
export const DISCOVERY_KEYWORDS: Record<string, string[]> = {
  "Textiles & Soft Furnishings": ["sprei", "gorden", "karpet"],
  "Household Appliances": ["kipas angin", "rice cooker", "setrika"],
  Shoes: ["sepatu", "sandal", "sneakers"],
  "Computers & Office Equipment": ["keyboard", "printer"],
  "Pet Supplies": ["makanan kucing", "pasir kucing", "anjing"],
  "Sports & Outdoor": ["raket", "sepeda", "tenda camping"],
  "Toys & Hobbies": ["mainan anak", "puzzle", "boneka"],
  Furniture: ["lemari", "kursi", "meja"],
  "Tools & Hardware": ["obeng", "mesin bor", "tang"],
  "Home Improvement": ["wallpaper dinding", "lampu led", "kran air"],
  "Automotive & Motorcycle": ["helm", "oli motor", "aksesoris motor"],
  "Fashion Accessories": ["topi", "kacamata", "ikat pinggang"],
  Health: ["vitamin", "suplemen", "masker kesehatan"],
  "Books, Magazines & Audio": ["buku", "novel", "al quran"],
  "Kids' Fashion": ["baju anak", "celana anak", "setelan anak"],
  "Pre-Owned": ["preloved", "barang bekas", "second"],
  Collectibles: ["action figure", "photocard", "koleksi"],
  "Jewelry Accessories & Derivatives": ["cincin emas", "logam mulia", "perhiasan"],
};
