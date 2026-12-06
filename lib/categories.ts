/**
 * Category tree for Riset Produk: TikTok Shop Indonesia's own tree (28 top categories, 2 levels), copied from
 * its public sitemap (shop-id.tokopedia.com/c) and translated to Indonesian. Which sub-category a product lands in
 * is decided from its title, because TikTok Shop search returns only one (often wrong) level and Shopee none.
 * Stored as "Top › Sub" in research_products.category; the UI reads both levels from that string.
 */

type SubDef = { name: string; kw?: string; not?: string };
type TopDef = { name: string; subs: SubDef[] };

const PW = "Pakaian & Dalaman Wanita";
const PM = "Pakaian & Dalaman Pria";
const SEPATU = "Sepatu";
const TAS = "Tas & Koper";
const ANAK = "Fashion Anak";
const RUMAH = "Perlengkapan Rumah";
const KANTOR = "Komputer & Peralatan Kantor";
const BAYI = "Bayi & Ibu Hamil";

/** Level 1 and 2 in the order of the TikTok Shop sitemap. A sub without `kw` is listed but never matched by title. */
export const CATEGORY_TREE: TopDef[] = [
  { name: PW, subs: [{ name: "Pakaian Dalam Wanita" }, { name: "Setelan & Set Wanita" }, { name: "Dress Wanita" }, { name: "Atasan Wanita" }, { name: "Piyama & Pakaian Santai Wanita" }, { name: "Bawahan Wanita" }, { name: "Pakaian Khusus Wanita" }] },
  {
    name: "Ponsel & Elektronik",
    subs: [
      { name: "Aksesoris Ponsel", kw: "casing|case|charger|kabel data|holder hp|tempered glass|anti gores|popsocket|pop socket|powerbank|power bank|ring holder|tongsis|pelindung kamera|softcase|hardcase|sarung hp" },
      { name: "Audio & Video", kw: "earphone|headset|headphone|tws|speaker|earbuds?|microphone|mic|soundbar|proyektor|projector|walkman|speaker bluetooth|tv box|set top box" },
      { name: "Perangkat Pintar & Wearable", kw: "smartwatch|smart watch|jam pintar|smartband|smart band|gelang pintar|airtag|gps tracker|tracker" },
      { name: "Kamera & Fotografi", kw: "kamera|camera|tripod|ring light|lensa|gimbal|action cam|drone|softbox|monopod|kamera cctv|cctv" },
      { name: "Aksesoris Universal", kw: "kabel|adaptor|colokan|otg|card reader|converter|kabel roll|steker|hub usb|kabel hdmi|baterai" },
      { name: "Gaming & Konsol", kw: "gaming|joystick|gamepad|konsol|ps4|ps5|nintendo|xbox|controller|steam deck" },
      { name: "Ponsel & Tablet", kw: "handphone|smartphone|hp android|iphone|tablet|ipad|samsung galaxy|xiaomi redmi|hp second" },
      { name: "Aksesoris Tablet & Komputer", kw: "stylus|pen tablet|case tablet|sarung tablet|keyboard tablet|stand tablet|stand laptop|laptop stand" },
      { name: "Elektronik Rekondisi", kw: "refurbished|rekondisi" },
      { name: "Perangkat Edukasi", kw: "kamus elektronik|translator|e-reader|kids tablet|robot edukasi|mesin ketik" },
    ],
  },
  {
    name: "Aksesoris Fashion",
    subs: [
      { name: "Kacamata", kw: "kacamata|sunglasses|softlens|lensa kontak|frame kacamata" },
      { name: "Aksesoris Rambut", kw: "ikat rambut|jepit|jepitan|bando|scrunchie|hairclip|jedai|kuncir|bandana|pita rambut" },
      { name: "Perhiasan Fashion & Aksesoris", kw: "kalung|gelang|anting|cincin|bros|liontin|choker|aksesoris" },
      { name: "Wig & Hair Extension", kw: "wig|rambut palsu|hair extension|sambungan rambut|hairpiece" },
      { name: "Aksesoris Pakaian", kw: "ikat pinggang|sabuk|syal|scarf|topi|sarung tangan|dasi|kaos tangan|manset" },
      { name: "Jam Tangan Fashion & Aksesoris", kw: "jam tangan|watch|tali jam|strap jam" },
      { name: "Kain Jahit Pakaian", kw: "kain meteran|kain per meter|bahan kain" },
      { name: "Aksesoris Pernikahan", kw: "wedding|pengantin|seserahan|hantaran|mahar" },
    ],
  },
  { name: PM, subs: [{ name: "Atasan Pria" }, { name: "Bawahan Pria" }, { name: "Setelan & Set Pria" }, { name: "Pakaian Dalam & Kaus Kaki Pria" }, { name: "Piyama & Pakaian Santai Pria" }, { name: "Pakaian Acara Khusus Pria" }] },
  {
    name: RUMAH,
    subs: [
      { name: "Perawatan Rumah", kw: "sapu|pel|lap|deterjen|pembersih|sikat|pewangi|sabun cuci|spons|pengharum|obat nyamuk|kamper|cuci piring|kain lap|pembersih lantai|karbol|pemutih" },
      { name: "Perlengkapan Kamar Mandi", kw: "gayung|ember|tempat sabun|sikat wc|keset|gantungan handuk|dispenser sabun|tirai mandi|tempat sikat gigi|rak kamar mandi" },
      { name: "Organizer Rumah", kw: "rak|organizer|laci|keranjang|lemari|gantungan|hanger|tempat sepatu|tempat bumbu|tempat sampah|storage|kotak penyimpanan|rak sepatu|tempat penyimpanan" },
      { name: "Dekorasi Rumah", kw: "dekorasi|hiasan|vas|jam dinding|lilin|poster|stiker dinding|cermin|bingkai|bunga artifisial|patung|hiasan dinding|pajangan|wall decor" },
      { name: "Perlengkapan Pesta & Perayaan", kw: "natal|christmas|xmas|santa|balon|banner|ulang tahun|imlek|lebaran|hampers?|parcel|parsel|gift ?(set|box)|kado|hadiah|souvenir|bingkisan|kemasan|box dus|dus kue|kotak kue|paper bag|kotak kado|tahun baru|terompet|pohon natal|packaging" },
      { name: "Peralatan Laundry", kw: "jemuran|gantungan baju|keranjang cucian|laundry|pembersih bulu|jaring cuci|tali jemuran|penjepit baju|jepitan baju" },
      { name: "Lain-lain Rumah Tangga", kw: "payung|umbrella|kipas tangan|korek api|kantong plastik|plastik sampah" },
    ],
  },
  {
    name: "Kecantikan & Perawatan Pribadi",
    subs: [
      { name: "Perawatan Tangan & Kaki", kw: "hand ?cream|krim tangan|handbody|hand body|foot|kutek|nail|kuku|pedikur|manikur|masker kaki|scrub kaki|cuticle" },
      { name: "Perawatan Mata & Telinga", kw: "cotton bud|korek kuping|eye mask|masker mata|obat mata|eye ?drops?|pembersih telinga" },
      { name: "Alat Perawatan Pribadi", kw: "catok|hair ?dryer|pengering rambut|alat cukur|shaver|trimmer|epilator|catokan|face roller|gua sha|sikat wajah|alat facial|sisir listrik|pelurus rambut" },
      { name: "Makeup", kw: "makeup|make up|lipstik|lipstick|lip ?(tint|cream|balm|gloss|stain)|cushion|foundation|bedak|maskara|mascara|eyeliner|eyeshadow|blush|concealer|primer|setting spray|highlighter|contour|palette|bulu mata|eyelash|pensil alis|alis" },
      { name: "Skincare", kw: "serum|skincare|moisturi[sz]er|pelembab|toner|sunscreen|sunblock|facial wash|face wash|sabun wajah|essence|peeling|masker wajah|niacinamide|cream (siang|malam)|krim|jerawat|brightening|wajah|night cream|day cream|acne|eye cream|retinol|ceramide|micellar|cleanser|sheet mask" },
      { name: "Perawatan & Penataan Rambut", kw: "shampo|sampo|conditioner|hair ?(mask|oil|serum|vitamin|tonic|spray|gel|wax|color)|pomade|minyak rambut|semir rambut|pewarna rambut|vitamin rambut|catok rambut" },
      { name: "Perawatan Hidung & Mulut", kw: "pasta gigi|sikat gigi|mouthwash|obat kumur|pemutih gigi|dental|benang gigi|inhaler|nasal|whitening gigi" },
      { name: "Perawatan Mandi & Tubuh", kw: "sabun mandi|shower (gel|package)|body ?(lotion|wash|scrub|butter|oil)|bath|scrub|lulur|loofah|sabun batang|bubble bath|sabun" },
      { name: "Wewangian", kw: "parfum|perfume|eau de|edp|edt|body mist|cologne|bibit parfum|minyak wangi" },
      { name: "Perawatan Pribadi Khusus", kw: "kondom|lubricant|pelumas" },
      { name: "Perawatan Pria", kw: "for men|men'?s care|aftershave|beard|jenggot|kumis|cukur|pomade pria|skincare pria|serum pria|sabun pria" },
      { name: "Perawatan Wanita", kw: "pembalut|pantyliner|menstrual|cup menstruasi|miss v|sabun kewanitaan|feminine|intimate wash" },
    ],
  },
  { name: SEPATU, subs: [{ name: "Aksesoris Sepatu", kw: "insole|tali sepatu|semir sepatu|pembersih sepatu|shoe tree|sikat sepatu|pelindung sepatu|pembersih sneaker|sol sepatu" }, { name: "Sepatu Wanita" }, { name: "Sepatu Pria" }] },
  {
    name: "Olahraga & Outdoor",
    subs: [
      { name: "Aksesoris Olahraga & Outdoor", kw: "sweatband|pelindung lutut|decker|hand grip|armband|shaker|botol olahraga|sarung tangan sepeda|handuk olahraga|headband olahraga" },
      { name: "Pakaian Olahraga & Outdoor", kw: "jersey|jersi|baju olahraga|jaket gunung|jas hujan|mantel hujan|raincoat|rain ?suit|pon[c]?ho|jaket outdoor|windbreaker|celana training|kaos olahraga|legging olahraga|rain coat|celana jas hujan|setelan jas hujan" },
      { name: "Fitness", kw: "yoga|dumbbell|resistance band|jump rope|skipping|gym|barbel|treadmill|matras|push up|sit up|alat fitness|kettlebell|pull up" },
      { name: "Pakaian Renang & Selancar", kw: "baju renang|swimsuit|bikini|wetsuit|rash ?guard|kacamata renang|burkini" },
      { name: "Sepatu Olahraga", kw: "sepatu (olahraga|lari|futsal|bola|badminton|basket|running|hiking|trekking|gunung)|futsal" },
      { name: "Camping & Hiking", kw: "camping|tenda|hiking|carrier|pendaki|gunung|survive|sleeping bag|hipotermia|trekking|kompor portable|hammock|flysheet|nesting|headlamp" },
      { name: "Olahraga Bola", kw: "bola|basket|voli|badminton|raket|shuttlecock|tenis|golf|ping pong|tenis meja|sepak bola|baseball" },
      { name: "Olahraga Air", kw: "kano|kayak|snorkel|diving|selam|pelampung|surf|paddle" },
      { name: "Peralatan Rekreasi & Outdoor", kw: "pancing|joran|reel pancing|umpan|sepeda|skateboard|sepatu roda|skuter|layang|piknik|teropong|binocular" },
      { name: "Olahraga Musim Dingin", kw: "ski|snowboard|sarung tangan salju|jaket salju|thermal inner" },
      { name: "Toko Penggemar", kw: "jersey (timnas|barcelona|real madrid|manchester|liverpool|persib|persija|arema)|merchandise tim|supporter" },
      { name: "Permainan Halaman", kw: "lawn|cornhole|croquet|permainan outdoor" },
    ],
  },
  {
    name: TAS,
    subs: [
      { name: "Tas Wanita" },
      { name: "Tas Pria" },
      { name: "Tas Fungsional", kw: "tas laptop|sleeve laptop|tas kamera|ransel|backpack|tas sekolah|tas gym|tas olahraga|tas bekal|lunch bag|waist ?bag|tas pinggang|chest bag|tas dada|tas lipat" },
      { name: "Koper & Tas Travel", kw: "koper|luggage|travel bag|tas travel|tas pakaian" },
      { name: "Aksesoris Tas", kw: "dompet|gantungan tas|tali tas|bag charm|rain ?cover tas|pelindung tas|organizer tas|cover tas" },
    ],
  },
  {
    name: "Mainan & Hobi",
    subs: [
      { name: "Mainan Klasik & Unik", kw: "squishy|slime|pop it|fidget|gasing|kelereng|yoyo|mainan tradisional|mainan" },
      { name: "Boneka & Mainan Mewah", kw: "boneka|stuffed|plush|barbie|doll|teddy" },
      { name: "Permainan & Puzzle", kw: "puzzle|board ?game|kartu remi|monopoli|catur|ular tangga|uno|lego|balok|bricks|permainan" },
      { name: "Mainan Olahraga & Outdoor", kw: "kolam renang anak|mainan pasir|balon air|trampolin|mainan outdoor|bola karet" },
      { name: "Mainan Edukasi", kw: "edukasi|montessori|flash ?card|abjad|busy ?board|mainan edukatif|alat peraga" },
      { name: "DIY", kw: "diy|kerajinan|craft (set|kit)|diamond painting|cat air|kuas|rajut|benang|manik|resin|clay|origami|kristik|sulam" },
      { name: "Mainan Elektrik & RC", kw: "remote control|rc|mobil remot|robot|mainan listrik|tamiya|helikopter|mobil mainan" },
      { name: "Alat Musik & Aksesoris", kw: "gitar|ukulele|piano|keyboard musik|drum|harmonika|seruling|suling|biola|alat musik|kalimba|senar|capo" },
    ],
  },
  {
    name: "Otomotif & Motor",
    subs: [
      { name: "Aksesoris Interior Mobil", kw: "jok mobil|sarung jok|karpet mobil|pengharum mobil|parfum mobil|sunshade|tisu mobil|sarung setir|cover setir|holder mobil|gantungan mobil|aksesoris mobil" },
      { name: "Perawatan & Pencucian Mobil", kw: "sampo mobil|poles|wax|semir|kanebo|lap microfiber|snow wash|pembersih mobil|coating|pembersih kaca|cuci mobil" },
      { name: "Perkakas Perbaikan Mobil", kw: "dongkrak|kunci inggris|tool ?kit|kabel jumper|kompresor|pompa ban|tambal ban|multitester" },
      { name: "Elektronik Mobil", kw: "dashcam|dash cam|head unit|tv mobil|car charger|charger mobil|kamera mundur|gps mobil|audio mobil" },
      { name: "Lampu Mobil", kw: "lampu mobil|led mobil|headlamp|lampu sein|fog lamp|bohlam mobil|headlight" },
      { name: "Aksesoris Eksterior Mobil", kw: "cover mobil|body cover mobil|stiker mobil|wiper|spoiler|bumper|spion mobil|antena mobil|mudguard|roof rack|pelindung mobil" },
      { name: "Aksesoris Motor", kw: "helm|spion|cover motor|cover sepeda motor|body cover|sarung motor|holder motor|handgrip|sarung tangan motor|jaket motor|top box|stiker motor|pelindung motor|reflektif|rompi safety|aksesoris motor" },
      { name: "Quad, Motorhome & Perahu", kw: "quad|atv|karavan|perahu|boat|motorhome|mesin tempel" },
      { name: "Suku Cadang Mobil", kw: "oli mobil|aki mobil|kampas rem mobil|filter mobil|busi mobil|ban mobil|velg mobil|sparepart mobil|suku cadang mobil|radiator" },
      { name: "Suku Cadang Motor", kw: "kampas rem|oli motor|busi|ban motor|velg motor|rantai|gear set|knalpot|filter udara|sparepart motor|spakbor|aki motor|v-belt|oli|aki" },
    ],
  },
  { name: ANAK, subs: [{ name: "Sepatu Anak Perempuan" }, { name: "Pakaian Anak Laki-laki" }, { name: "Pakaian Anak Perempuan" }, { name: "Aksesoris Fashion Anak", kw: "bando anak|topi anak|tas anak|kacamata anak|jepit anak" }, { name: "Sepatu Anak Laki-laki" }] },
  {
    name: "Perlengkapan Dapur",
    subs: [
      { name: "Peralatan Minum", kw: "botol minum|tumbler|gelas|mug|sedotan|termos|jug" },
      { name: "Alat & Gadget Dapur", kw: "spatula|saringan|parutan|pemotong|timbangan dapur|sendok sayur|tudung saji|food cover|penutup makanan|pengupas|gadget dapur|toples|wadah|container|lunch ?box|kotak makan|tupperware|tempat makan|rak piring" },
      { name: "Peralatan Baking", kw: "loyang|cetakan|piping|spatula kue|baking|kertas roti|cup cake|cupcake|kertas minyak" },
      { name: "Pisau Dapur", kw: "pisau|talenan|asahan|gunting dapur" },
      { name: "Peralatan Masak", kw: "panci|wajan|teflon|penggorengan|kukusan|dandang|presto|griddle|casserole|tutup panci|set panci" },
      { name: "Peralatan Bar & Wine", kw: "wine|cocktail|ice bucket|pembuka botol|gelas wine|bar set" },
      { name: "Alat Makan & Peralatan Meja", kw: "sendok|garpu|piring|mangkok|alat makan|sumpit|set makan|taplak|tatakan|alas piring" },
      { name: "Barbekyu", kw: "bbq|barbeque|barbecue|panggangan|pemanggang|grill" },
      { name: "Peralatan Teh & Kopi", kw: "teko|cangkir|french press|dripper|v60|saringan kopi|moka pot|cangkir kopi|gelas kopi|tea set" },
    ],
  },
  {
    name: KANTOR,
    subs: [
      { name: "Alat Tulis & Perlengkapan Kantor", kw: "kalender|calendar|planner|agenda|perencana|diary|jurnal|buku catatan|notebook|pulpen|pensil|spidol|stabilo|penghapus|penggaris|stapler|map|binder|sticky note|lakban|isolasi|buku tulis|tempat pensil|kertas|tinta|amplop|label" },
      { name: "Penyimpanan Data & Software", kw: "flashdisk|hardisk|hard disk|ssd|memory card|microsd|software|antivirus" },
      { name: "Aksesoris Komputer", kw: "mouse|keyboard|mousepad|webcam|monitor stand|cooling pad|kabel vga|usb hub" },
      { name: "Peralatan Kantor", kw: "printer|scanner|kalkulator|laminating|mesin hitung|label printer|thermal printer|mesin absensi" },
      { name: "Komponen Desktop & Laptop", kw: "ram|motherboard|prosesor|processor|vga|gpu|psu|casing pc|fan pc|heatsink|thermal paste" },
      { name: "Komponen Jaringan", kw: "router|modem|wifi|access point|repeater|kabel lan|antena" },
      { name: "Komputer Desktop, Laptop & Tablet", kw: "laptop|notebook|pc rakitan|komputer|macbook|chromebook|monitor" },
    ],
  },
  {
    name: BAYI,
    subs: [
      { name: "Perawatan & Kesehatan Bayi", kw: "popok|diaper|tisu basah|baby (oil|lotion|powder|shampoo|cream)|minyak telon|bedak bayi|sabun bayi|termometer bayi|telon|gurita" },
      { name: "Pakaian & Sepatu Bayi", kw: "baju bayi|romper|jumper bayi|bedong|sarung tangan bayi|kaos kaki bayi|sepatu bayi|topi bayi|swaddle|setelan bayi|prewalker" },
      { name: "Furnitur Bayi", kw: "box bayi|ranjang bayi|kasur bayi|baby crib|kursi makan bayi|high chair|bouncer|kursi bayi" },
      { name: "Perlengkapan Ibu Hamil", kw: "hamil|ibu hamil|korset hamil|baju hamil|maternity|bantal hamil|vitamin hamil" },
      { name: "Mainan Bayi", kw: "mainan bayi|rattle|teether|gigitan bayi|playmat|activity gym|baby toys|newborn toys" },
      { name: "Keamanan Bayi", kw: "baby safety|pagar bayi|baby gate|pelindung sudut|baby monitor|penutup stopkontak" },
      { name: "Perlengkapan Perjalanan Bayi", kw: "stroller|kereta dorong|gendongan|carrier bayi|car seat|baby bag|tas bayi|tas popok" },
      { name: "Aksesoris Fashion Bayi", kw: "bando bayi|headband bayi|slabber|bib|celemek bayi" },
      { name: "Menyusui & Makan", kw: "botol susu|dot|empeng|pompa asi|breast pump|steril|mpasi|sendok bayi|piring bayi|nursing|sterilizer|asi" },
    ],
  },
  {
    name: "Perkakas & Hardware",
    subs: [
      { name: "Alat Ukur", kw: "meteran|waterpass|jangka sorong|multimeter|laser ukur|penggaris besi" },
      { name: "Perkakas Listrik", kw: "bor|gerinda|bor listrik|obeng listrik|gergaji listrik|cordless|heat gun|impact|jigsaw" },
      { name: "Perkakas Taman", kw: "gunting tanaman|sekop|cangkul|selang air|sprayer|alat berkebun" },
      { name: "Hardware", kw: "baut|mur|paku|engsel|gembok|kunci|rantai|sekrup|lem|kawat|kait|handle|rel" },
      { name: "Peralatan Solder", kw: "solder|timah solder|flux|desoldering|soldering" },
      { name: "Perkakas Tangan", kw: "obeng|tang|kunci pas|kunci inggris|palu|gergaji|cutter|pahat|set perkakas|toolkit|tool set|kikir" },
      { name: "Pompa & Pipa", kw: "pompa|pipa|keran|pvc|water pump|sambungan pipa|stop kran|filter air" },
      { name: "Organizer Perkakas", kw: "tool ?box|kotak perkakas|rak perkakas|tas perkakas|organizer baut" },
    ],
  },
  {
    name: "Tekstil & Furnitur Lunak",
    subs: [
      { name: "Sprei & Linen", kw: "sprei|seprai|bedcover|bed cover|sarung bantal|guling|bantal|selimut|quilt|bed sheet|comforter|duvet|topper|sarung guling" },
      { name: "Tekstil Rumah Tangga", kw: "handuk|gorden|tirai|karpet|taplak meja|serbet|sarung kursi|cover sofa|alas meja|tikar|hordeng|sarung sofa" },
      { name: "Kain & Perlengkapan Jahit", kw: "kain|benang jahit|jarum|mesin jahit|kancing|resleting|zipper|renda|perca|dakron|busa" },
    ],
  },
  {
    name: "Perlengkapan Hewan Peliharaan",
    subs: [
      { name: "Grooming Anjing & Kucing", kw: "sampo kucing|grooming|sisir kucing|sikat bulu|gunting kuku|cukur bulu" },
      { name: "Pasir Kucing", kw: "pasir kucing|litter|toilet kucing|tempat pup" },
      { name: "Aksesoris Anjing & Kucing", kw: "kalung kucing|harness|tali tuntun|leash|mainan kucing|tempat makan kucing|garukan|cakar|tas kucing|mainan anjing|kucing|anjing|pet" },
      { name: "Ikan & Akuarium", kw: "aquarium|akuarium|ikan|filter akuarium|pakan ikan|aerator|aquascape|kolam ikan|ikan hias|koi" },
      { name: "Kesehatan Anjing & Kucing", kw: "obat kucing|vitamin kucing|obat kutu|anti kutu|vaksin|suplemen kucing|salep kucing" },
      { name: "Hewan Kecil", kw: "hamster|kelinci|marmut|guinea|hedgehog|sugar glider|kandang hamster|pakan hamster" },
      { name: "Pakaian Anjing & Kucing", kw: "baju kucing|baju anjing|kostum kucing|jaket anjing|dog clothes" },
      { name: "Makanan Anjing & Kucing", kw: "makanan kucing|makanan anjing|cat food|dog food|whiskas|pro plan|royal canin|catfood|snack kucing|churu|wet food|dry food|pakan kucing" },
      { name: "Hewan Ternak & Unggas", kw: "ayam|bebek|ternak|kandang ayam|pakan ternak|sapi|kambing|puyuh|pakan ayam|mesin tetas" },
      { name: "Furnitur Anjing & Kucing", kw: "kasur kucing|kasur anjing|rumah kucing|cat tree|tempat tidur kucing|menara kucing" },
      { name: "Perlengkapan Burung", kw: "burung|sangkar|kandang burung|pakan burung|kenari|lovebird|voer|kolibri" },
      { name: "Reptil & Amfibi", kw: "reptil|ular|kura|iguana|gecko|terrarium|amfibi|katak|kadal" },
    ],
  },
  {
    name: "Perbaikan Rumah",
    subs: [
      { name: "Perlengkapan Kamar Mandi Permanen", kw: "keran|shower ?head|kepala shower|shower set|selang shower|kloset|toilet|wastafel|bak mandi|jet washer|kran|bidet|floor drain|closet" },
      { name: "Perlengkapan Taman", kw: "taman|tanaman|bibit|benih|pot tanaman|pupuk|media tanam|rak tanaman|greenhouse|polybag|tanah|cocopeat" },
      { name: "Lampu & Penerangan", kw: "lampu|led|bohlam|downlight|lampu tidur|lampu meja|lampu dinding|lampu hias|neon|string light|fairy light|lampu belajar|senter" },
      { name: "Perlengkapan Bangunan", kw: "cat|semen|keramik|lantai|plafon|wallpaper|pintu|jendela|triplek|plint|panel|vinyl|pagar|atap|genteng|seng" },
      { name: "Perlengkapan Dapur Permanen", kw: "kitchen sink|sink|wastafel dapur|kran dapur|cooker hood|kitchen set" },
      { name: "Peralatan & Perlengkapan Listrik", kw: "stopkontak|saklar|kabel listrik|stop kontak|terminal listrik|mcb|fitting|colokan|timer listrik|stabilizer|inverter|trafo" },
      { name: "Keamanan & Keselamatan", kw: "cctv|alarm|gembok|kunci pintar|smoke detector|apar|fire extinguisher|pemadam|doorbell|bel pintu|brankas|apd" },
      { name: "Sistem Rumah Pintar", kw: "smart home|smart plug|smart lamp|wifi plug|tuya|google home|alexa|smart switch|lampu pintar" },
      { name: "Tenaga Surya & Angin", kw: "solar|panel surya|surya|tenaga surya|solar panel|solar cell" },
    ],
  },
  {
    name: "Makanan & Minuman",
    subs: [
      { name: "Makanan Pokok & Kering", kw: "mie|bihun|beras|pasta|sereal|oat|granola|abon|sarden|kornet|kaleng|instan|bubur|sambal|saus|kecap|terasi" },
      { name: "Minuman", kw: "kopi|teh|sirup|jus|boba|minuman|air mineral|soda|bubuk minuman|matcha|sari|jamu|es teh|cendol|nutrisari|thai tea|green tea" },
      { name: "Camilan", kw: "snack|camilan|keripik|cokelat|coklat|permen|biskuit|kurma|kue kering|wafer|kacang|makaroni|cemilan|basreng|seblak|kerupuk|mochi|brownies|dodol|manisan|jelly" },
      { name: "Bahan Pokok & Masak", kw: "minyak goreng|gula|garam|tepung|bumbu|rempah|merica|bawang|santan|penyedap|kaldu|kunyit|cuka|saus tiram" },
      { name: "Baking", kw: "tepung terigu|ragi|baking powder|vanili|pewarna makanan|selai|topping|meises|whipped|cream cheese|margarin|bahan kue" },
      { name: "Susu & Olahan Susu", kw: "susu|keju|yogurt|yoghurt|mentega|butter|krimer|whipping|susu bubuk|susu uht|susu kental" },
      { name: "Makanan Segar & Beku", kw: "frozen|nugget|sosis|daging|sayur|buah|telur|bakso|dimsum|siomay|beku|seafood|udang|cumi" },
      { name: "Bir, Anggur & Minuman Keras", kw: "bir|beer|anggur|whisky|vodka|sake|soju|arak|liquor" },
    ],
  },
  {
    name: "Fashion Muslim",
    subs: [
      { name: "Hijab", kw: "hijab|jilbab|pashmina|kerudung|bergo|khimar|ciput|segi empat" },
      { name: "Pakaian Muslim Wanita", kw: "gamis|abaya|tunik muslim|baju muslim|dress muslim|kaftan|setelan muslim" },
      { name: "Pakaian Muslim Pria", kw: "koko|baju koko|jubah|thobe|kemeja koko|sirwal" },
      { name: "Aksesoris Islami", kw: "tasbih|peci|kopiah|sorban|surban|kopyah|jam azan" },
      { name: "Perlengkapan Ibadah", kw: "mukena|sajadah|sarung|al-?quran|rukuh|perlengkapan sholat" },
      { name: "Pakaian Olahraga Islami", kw: "burkini|hijab sport|baju renang muslim|pakaian renang muslimah" },
      { name: "Outerwear Muslim", kw: "outer muslim|cardigan muslim|kimono muslim|jaket muslim|blazer muslim" },
      { name: "Pakaian Muslim Anak", kw: "gamis anak|koko anak|hijab anak|muslim anak|mukena anak" },
      { name: "Perlengkapan Umroh", kw: "umroh|umrah|haji|ihram|koper haji|tas haji|set umroh" },
    ],
  },
  {
    name: "Buku, Majalah & Audio",
    subs: [
      { name: "Humaniora & Ilmu Sosial", kw: "buku (sejarah|politik|agama|psikologi|filsafat|sosial)" },
      { name: "Gaya Hidup & Hobi", kw: "buku (resep|masak|hobi|kesehatan|diet|travel|desain)" },
      { name: "Sastra & Seni", kw: "novel|komik|sastra|puisi|cerpen|buku seni" },
      { name: "Pendidikan & Sekolah", kw: "buku (pelajaran|sekolah|soal|latihan)|lks|kamus|utbk|modul|kunci jawaban" },
      { name: "Buku Anak & Bayi", kw: "buku (anak|cerita anak|dongeng|bayi)|board book" },
      { name: "Ekonomi & Manajemen", kw: "buku (bisnis|ekonomi|manajemen|investasi|keuangan|marketing)" },
      { name: "Sains & Teknologi", kw: "buku (sains|teknologi|coding|programming|komputer|matematika)" },
      { name: "Majalah & Koran", kw: "majalah|koran|tabloid" },
      { name: "Video & Musik", kw: "dvd|cd musik|vinyl|piringan hitam|kaset|album musik|blu-ray" },
    ],
  },
  {
    name: "Peralatan Rumah Tangga",
    subs: [
      { name: "Peralatan Rumah Tangga Umum", kw: "kipas|kipas angin|setrika|vacuum|penyedot debu|humidifier|diffuser|air purifier|pembersih udara|dehumidifier|heater|pemanas|steamer|robot vacuum|exhaust" },
      { name: "Peralatan Dapur Elektrik", kw: "rice cooker|air fryer|blender|mixer|kompor|oven|microwave|toaster|dispenser|kettle|teko listrik|slow cooker|juicer|waffle|sandwich maker|coffee maker|mesin kopi|chopper|food processor|penanak nasi" },
      { name: "Peralatan Rumah Besar", kw: "kulkas|mesin cuci|ac|air conditioner|freezer|lemari es|tv|televisi|water heater|pemanas air|pendingin ruangan" },
      { name: "Peralatan Komersial", kw: "komersial|mesin es|showcase|etalase pendingin|mesin penggiling|mesin press" },
    ],
  },
  {
    name: "Kesehatan",
    subs: [
      { name: "Nutrisi & Kebugaran", kw: "vitamin|suplemen|multivitamin|madu|kapsul|herbal|jahe merah|kolagen|protein|whey|probiotik|omega|minyak ikan|temulawak|propolis|spirulina|minuman kesehatan" },
      { name: "Pengobatan Alternatif", kw: "minyak angin|koyo|balsem|bekam|akupunktur|terapi|kerokan|salep herbal|minyak urut|obat tradisional" },
      { name: "Perlengkapan Medis", kw: "masker medis|termometer|tensimeter|oximeter|plester|hand sanitizer|obat|kasa|perban|kursi roda|tongkat|kruk|nebulizer|test pack|glukometer|stetoskop|antiseptik|alat kesehatan|p3k|first aid" },
    ],
  },
  {
    name: "Furnitur",
    subs: [
      { name: "Furnitur Komersial", kw: "meja kasir|kursi cafe|rak toko|etalase|display rak|meja salon|kursi barber" },
      { name: "Furnitur Outdoor", kw: "kursi taman|meja taman|bangku taman|kursi outdoor|ayunan|gazebo" },
      { name: "Furnitur Indoor", kw: "kursi|meja|rak buku|meja belajar|meja lipat|bean bag|pouf|sketsel|partisi|kursi gaming|meja laptop|meja komputer|meja kerja" },
      { name: "Furnitur Anak", kw: "meja belajar anak|kursi anak|ranjang anak|lemari anak|rak mainan|tempat tidur anak|kasur anak|meja anak" },
      { name: "Furnitur Rumah", kw: "sofa|meja makan|tempat tidur|ranjang|kasur|dipan|bufet|nakas|meja rias|rak tv|lemari pakaian|meja tv" },
    ],
  },
  {
    name: "Perhiasan & Turunannya",
    subs: [
      { name: "Kristal Alam", kw: "kristal alam|crystal|kuarsa|amethyst" },
      { name: "Batu Permata Buatan", kw: "moissanite|cubic zirconia|zirkon|batu sintetis" },
      { name: "Platinum & Emas Karat", kw: "platinum|emas (14|18|22|24)k|emas karat" },
      { name: "Perak", kw: "perak|sterling|925" },
      { name: "Kristal Non-alami", kw: "swarovski|kristal buatan" },
      { name: "Giok", kw: "giok|jade|jadeite" },
      { name: "Batu Semi Mulia", kw: "batu semi mulia|akik|agate|garnet|opal|turquoise|lapis|batu akik|moonstone|onyx" },
      { name: "Mutiara", kw: "mutiara|pearl" },
      { name: "Mellite", kw: "mellite|batu madu" },
      { name: "Amber", kw: "amber|ambar|kopal" },
      { name: "Emas", kw: "emas|logam mulia|antam|emas batangan|cincin emas|kalung emas|gelang emas" },
      { name: "Berlian", kw: "berlian|diamond|intan" },
      { name: "Rubi, Safir & Zamrud", kw: "rubi|ruby|safir|sapphire|zamrud|emerald" },
    ],
  },
  {
    name: "Koleksi",
    subs: [
      { name: "Kartu Koleksi & Aksesoris", kw: "trading card|pokemon|kartu koleksi|card sleeve|binder kartu|album kartu|top loader|yugioh|tcg|photocard|photo card" },
      { name: "Koleksi Olahraga", kw: "kartu pemain|memorabilia|bola tanda tangan|signed|autograph|miniatur klub|jersey vintage" },
      { name: "Hiburan", kw: "action figure|figure|funko|blind box|anime|figurine|diecast|die-cast|hotwheels|hot wheels|gundam|model kit|pop mart|lightstick|manga" },
      { name: "Barang Budaya", kw: "wayang|keris|topeng|gamelan|ukiran|lukisan|antik|barang antik|uang kuno|koin kuno|perangko|prangko|numismatik|miniatur rumah adat" },
    ],
  },
  {
    name: "Barang Bekas",
    subs: [
      { name: "Sepatu Bekas", kw: "(bekas|preloved|pre-loved|thrift|second) sepatu|sepatu (bekas|preloved|pre-loved|thrift|second)" },
      { name: "Tas & Koper Bekas", kw: "(bekas|preloved|pre-loved|thrift|second) (tas|koper)|(tas|koper) (bekas|preloved|pre-loved|thrift|second)" },
      { name: "Aksesoris Fashion Bekas", kw: "(bekas|preloved|pre-loved|thrift|second) (jam tangan|kacamata|kalung|aksesoris)" },
      { name: "Koper & Perjalanan Bekas", kw: "(bekas|preloved|pre-loved|thrift) (travel|koper)" },
      { name: "Kartu Koleksi Bekas", kw: "(bekas|preloved|pre-loved) kartu" },
      { name: "Ponsel & Elektronik Bekas", kw: "(bekas|second|seken|preloved|pre-loved|refurbished) (hp|handphone|iphone|samsung|laptop|ipad|tablet)|(hp|handphone|iphone|samsung|laptop|ipad|tablet) (bekas|second|seken|preloved|pre-loved)" },
    ],
  },
];

export const CATEGORY_TOPS: string[] = CATEGORY_TREE.map((top) => top.name);

/** All sub-category names of a top category, in tree order (for the filter UI). */
export function subsOf(top: string): string[] {
  return CATEGORY_TREE.find((entry) => entry.name === top)?.subs.map((sub) => sub.name) ?? [];
}

// ---- matching -------------------------------------------------------------------------------------------------

/** Keywords are whole words, so "peci" does not match "Special". */
const w = (source: string) => new RegExp(`\\b(?:${source})\\b`, "i");

const GENDER_PRIA = w("pria|cowok|laki[- ]?laki|men'?s?|man");
const GENDER_WANITA = w("wanita|cewek|perempuan|women'?s?|ladies|lady|girl");
const KIDS = w("anak|bayi|baby|kids?|balita|toddler");
const KIDS_GIRL = w("perempuan|cewek|girl|putri|princess");
const isPria = (title: string) => GENDER_PRIA.test(title) && !GENDER_WANITA.test(title);

type Rule = { any: RegExp; not?: RegExp; needs?: RegExp; pick: (title: string) => string };
const to = (top: string, sub: string) => () => `${top} › ${sub}`;
const byGender = (womenTop: string, womenSub: string, menTop: string, menSub: string) => (title: string) =>
  isPria(title) ? `${menTop} › ${menSub}` : `${womenTop} › ${womenSub}`;

/** Clothes shared by Women's and Men's: [women sub, men sub, keywords]. */
const CLOTHES: [string, string, string][] = [
  ["Pakaian Dalam Wanita", "Pakaian Dalam & Kaus Kaki Pria", "celana dalam|cd|bra|bh|underwear|bralette|korset|stagen|sport bra|kaus dalam|kaos dalam|lingerie|shapewear|boxer|brief|kolor|singlet|kaos kaki|kaus kaki|sock|socks"],
  ["Piyama & Pakaian Santai Wanita", "Piyama & Pakaian Santai Pria", "piyama|pajamas?|baju tidur|daster|loungewear|babydoll|homewear"],
  ["Dress Wanita", "Pakaian Acara Khusus Pria", "dress|gaun|midi|maxi|jumpsuit|overall|kebaya"],
  ["Setelan & Set Wanita", "Setelan & Set Pria", "setelan|stelan|one set|two ?piece|set (baju|atasan|celana|rok)|blazer set"],
  ["Bawahan Wanita", "Bawahan Pria", "celana|jeans|legging|kulot|jogger|cargo|shorts?|rok|skirt|bawahan|hot pants|palazzo"],
  ["Atasan Wanita", "Atasan Pria", "atasan|kaos|kemeja|blouse|blus|tunik|kardigan|cardigan|sweater|hoodie|jaket|crop top|tank ?top|polo|outer|vest|rompi|baju|t-?shirt|tee|sweatshirt"],
  ["Pakaian Khusus Wanita", "Pakaian Acara Khusus Pria", "kostum|costume|cosplay|seragam|uniform|baju adat|gaun pengantin|tuxedo|jas pria"],
];

const SHOE_KW = "sepatu|sneakers?|flat ?shoes|heels|slip ?on|wedges|sandal|sendal|selop|boots?|loafers|mules|flip ?flop";
const BAG_KW = "slingbag|sling bag|handbag|hand bag|hangbag|tote ?bag|clutch|shoulder ?bag|tas selempang|tas tangan|tas bahu|tas|tas kerja|bag";

/** Kids' fashion needs a kids word in the title, so adult "celana" never lands here. */
const KIDS_CLOTHING_KW = "baju|setelan|stelan|kaos|dress|celana|rok|piyama|romper|jumper|kemeja|jaket|sweater|hoodie";

function buildRules(): Rule[] {
  const rules: Rule[] = [];
  // Kids rules go first so they win ties against the adult clothes/shoes rules ("Baju Anak" vs "Baju").
  rules.push({ any: w(KIDS_CLOTHING_KW), needs: KIDS, pick: (t) => `${ANAK} › ${isPria(t) || w("laki[- ]?laki|cowok|boy").test(t) ? "Pakaian Anak Laki-laki" : "Pakaian Anak Perempuan"}` });
  rules.push({ any: w("sepatu|sandal|sendal"), needs: KIDS, pick: (t) => `${ANAK} › ${KIDS_GIRL.test(t) ? "Sepatu Anak Perempuan" : "Sepatu Anak Laki-laki"}` });
  for (const top of CATEGORY_TREE) {
    for (const sub of top.subs) if (sub.kw) rules.push({ any: w(sub.kw), not: sub.not ? w(sub.not) : undefined, pick: to(top.name, sub.name) });
  }
  for (const [womenSub, menSub, kw] of CLOTHES) rules.push({ any: w(kw), pick: byGender(PW, womenSub, PM, menSub) });
  rules.push({ any: w(SHOE_KW), pick: byGender(SEPATU, "Sepatu Wanita", SEPATU, "Sepatu Pria") });
  rules.push({ any: w(BAG_KW), not: w("laptop|hampers?|parcel|kalender|payung|baju|kaos"), pick: byGender(TAS, "Tas Wanita", TAS, "Tas Pria") });
  return rules;
}

const RULES = buildRules();

/** Source categories (Tokopedia-style) mapped onto our tops, used only when no title rule matches. */
const SOURCE_TO_TOP: Record<string, string> = {
  "fashion wanita": PW,
  "fashion pria": PM,
  "fashion muslim": "Fashion Muslim",
  "fashion anak & bayi": ANAK,
  "office & stationery": KANTOR,
  buku: "Buku, Majalah & Audio",
  "mainan & hobi": "Mainan & Hobi",
  "rumah tangga": RUMAH,
  pertukangan: "Perkakas & Hardware",
  dapur: "Perlengkapan Dapur",
  "perlengkapan pesta": RUMAH,
  kecantikan: "Kecantikan & Perawatan Pribadi",
  kesehatan: "Kesehatan",
  otomotif: "Otomotif & Motor",
  olahraga: "Olahraga & Outdoor",
  elektronik: "Ponsel & Elektronik",
  "komputer & laptop": KANTOR,
  "makanan & minuman": "Makanan & Minuman",
};

/**
 * "Top › Sub" for a product title, or null when no rule matches.
 * Sellers stuff titles with trailing keywords ("... Hampers Natal Kado Souvenir"), while the product itself is named
 * first ("Toples Karakter Natal ..."). So the rule matching EARLIEST in the title wins; at the same spot the longest phrase, then rule order.
 */
export function classifyTitle(title: string): string | null {
  // Promo tags like "[BEST SELLER]" or "(COD)" say nothing about the product: read the rest first, the whole title as a fallback.
  const stripped = title.replace(/\[[^\]]*\]|【[^】]*】|\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
  return (stripped && stripped !== title ? classifyPlain(stripped) : null) ?? classifyPlain(title);
}

function classifyPlain(title: string): string | null {
  let best: { at: number; len: number; pick: Rule["pick"] } | null = null;
  for (const rule of RULES) {
    const match = rule.any.exec(title);
    if (!match || (rule.not && rule.not.test(title)) || (rule.needs && !rule.needs.test(title))) continue;
    // earliest match wins; at the same spot the longer phrase wins ("mainan kucing" over "mainan")
    if (best === null || match.index < best.at || (match.index === best.at && match[0].length > best.len)) best = { at: match.index, len: match[0].length, pick: rule.pick };
  }
  return best ? best.pick(title) : null;
}

/** Category to store: our tree when a rule matches, otherwise the source's top level mapped onto ours, otherwise null. */
export function categorize(title: string, sourceCategory: string | null): string | null {
  const matched = classifyTitle(title);
  if (matched) return matched;
  const source = sourceCategory?.split("›")[0].trim() ?? "";
  if (CATEGORY_TOPS.includes(source)) return source;
  return SOURCE_TO_TOP[source.toLowerCase()] ?? null;
}

/** "Pakaian & Dalaman Wanita › Bawahan Wanita" -> "Bawahan Wanita"; null when the category has only one level. */
export function subCategory(category: string | null): string | null {
  const parts = category?.split("›").map((part) => part.trim()).filter(Boolean) ?? [];
  return parts.length > 1 ? parts[1] : null;
}
