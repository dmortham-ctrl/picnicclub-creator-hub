// Safe to use in the browser: no server code here.

/**
 * All of TikTok Shop's first-level categories for goods in Indonesia: TikTok's English name, its id and our name.
 * The creator API has no category list, so each id was read from, and checked against, the names in search results.
 * "Virtual Products" and "Bookings and coupons" are left out: they are not goods a creator can show.
 */
export const API_CATEGORIES: { name: string; id: string; title: string }[] = [
  { name: "Beauty & Personal Care", id: "601450", title: "Kecantikan & Perawatan Diri" },
  { name: "Womenswear & Underwear", id: "601152", title: "Fashion Wanita" },
  { name: "Muslim Fashion", id: "601303", title: "Fashion Muslim" },
  { name: "Menswear & Underwear", id: "824328", title: "Fashion Pria" },
  { name: "Food & Beverages", id: "700437", title: "Makanan & Minuman" },
  { name: "Home Supplies", id: "600001", title: "Perlengkapan Rumah" },
  { name: "Baby & Maternity", id: "602284", title: "Ibu & Bayi" },
  { name: "Phones & Electronics", id: "601739", title: "HP & Elektronik" },
  { name: "Kitchenware", id: "600024", title: "Peralatan Dapur" },
  { name: "Luggage & Bags", id: "824584", title: "Tas & Koper" },
  { name: "Textiles & Soft Furnishings", id: "600154", title: "Tekstil & Furnitur Lunak" },
  { name: "Household Appliances", id: "600942", title: "Peralatan Rumah Tangga" },
  { name: "Shoes", id: "601352", title: "Sepatu" },
  { name: "Computers & Office Equipment", id: "601755", title: "Komputer & Peralatan Kantor" },
  { name: "Pet Supplies", id: "602118", title: "Perlengkapan Hewan Peliharaan" },
  { name: "Sports & Outdoor", id: "603014", title: "Olahraga & Outdoor" },
  { name: "Toys & Hobbies", id: "604206", title: "Mainan & Hobi" },
  { name: "Furniture", id: "604453", title: "Furnitur" },
  { name: "Tools & Hardware", id: "604579", title: "Perkakas & Hardware" },
  { name: "Home Improvement", id: "604968", title: "Renovasi Rumah" },
  { name: "Automotive & Motorcycle", id: "605196", title: "Otomotif & Motor" },
  { name: "Fashion Accessories", id: "605248", title: "Aksesori Fashion" },
  { name: "Health", id: "700645", title: "Kesehatan" },
  { name: "Books, Magazines & Audio", id: "801928", title: "Buku, Majalah & Audio" },
  { name: "Kids' Fashion", id: "802184", title: "Fashion Anak" },
  { name: "Pre-Owned", id: "856720", title: "Barang Bekas" },
  { name: "Collectibles", id: "951432", title: "Koleksi" },
  { name: "Jewelry Accessories & Derivatives", id: "953224", title: "Perhiasan & Turunannya" },
];

/** The rankings also have a list across all categories. */
export const ALL_CATEGORIES = { name: "All", id: "", title: "Semua kategori" };
export const RANKED_CATEGORIES = [ALL_CATEGORIES, ...API_CATEGORIES];
