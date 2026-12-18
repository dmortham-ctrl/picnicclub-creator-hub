// Runs in the browser on TikTok Shop Partner Center > Affiliate products > Product Marketplace > Partner products
// (signed in as the MCN). For each category that the ranking pages do not offer, it picks the category in the
// Marketplace's own filter, scrolls until the whole list has loaded and reads every product card, then offers a button
// that opens picnicclub.id and hands the products to the import page. It only changes the category filter and
// scrolls: it never presses "Add", "Copy link" or "Contact". The Marketplace has no ranking; the import page orders
// the products by total sold. A full run takes some tens of minutes; it keeps its results in window.__pcMarket.
(() => {
  const SITE = "https://picnicclub.id";
  // Keep in step with MARKET_CATEGORIES in lib/riset-market.ts.
  const CATEGORIES = [
    "Textiles & Soft Furnishings", "Household Appliances", "Shoes", "Computers & Office Equipment", "Pet Supplies", "Sports & Outdoor",
    "Toys & Hobbies", "Furniture", "Tools & Hardware", "Home Improvement", "Automotive & Motorcycle", "Fashion Accessories", "Health",
    "Books, Magazines & Audio", "Kids' Fashion", "Pre-Owned", "Collectibles", "Jewelry Accessories & Derivatives",
  ];
  const CAP = 6000; // products read per category; the largest categories are far below this
  const state = (window.__pcMarket = { items: [], log: [], counts: {}, done: false, current: null });

  // Timers inside a worker keep their pace when the tab is in the background.
  const worker = new Worker(URL.createObjectURL(new Blob(["onmessage=e=>setTimeout(()=>postMessage(e.data.id),e.data.ms)"], { type: "text/javascript" })));
  const waiting = new Map();
  let ticket = 0;
  worker.onmessage = (event) => { waiting.get(event.data)?.(); waiting.delete(event.data); };
  const sleep = (ms) => new Promise((resolve) => { waiting.set(++ticket, resolve); worker.postMessage({ id: ticket, ms }); });

  const fiberOf = (el) => el[Object.keys(el).find((name) => name.startsWith("__reactFiber"))];
  // The category filter is a cascader: its props hold the options and the handler a pick calls.
  function cascader() {
    const input = document.querySelector('input[placeholder="Category"]');
    for (let node = input && fiberOf(input), hops = 0; node && hops < 60; node = node.return, hops++) {
      const p = node.memoizedProps;
      if (p && Array.isArray(p.options) && p.options.length && p.onChange) return p;
    }
    return null;
  }
  // A card's own product data, from the component that draws it.
  function productOf(img) {
    for (let node = fiberOf(img), hops = 0; node && hops < 12; node = node.return, hops++) {
      const product = node.memoizedProps?.product;
      if (product?.product_id) return product;
    }
    return null;
  }
  const cards = () => [...document.querySelectorAll("img")].map(productOf).filter(Boolean);
  const scroller = () => [...document.querySelectorAll("*")].filter((el) => el.scrollHeight > el.clientHeight + 50 && ["auto", "scroll"].includes(getComputedStyle(el).overflowY)).sort((a, b) => b.scrollHeight - a.scrollHeight)[0];
  const signature = () => cards().slice(0, 6).map((p) => p.product_id).join("|");

  async function readCategory(name) {
    const filter = cascader();
    const option = filter?.options.find((o) => o.name === name);
    if (!option) { state.log.push(`${name}: kategori tidak ada di filter`); return; }
    const before = signature();
    filter.onChange([[option.category_id]], [[option]]);
    // The list reloads; wait until it shows other products (or clearly stays the same) and has settled.
    let last = "";
    let same = 0;
    for (let i = 0; i < 60; i++) {
      await sleep(250);
      const now = signature();
      if (!now || (now === before && i < 20)) continue;
      same = now === last ? same + 1 : 0;
      last = now;
      if (same >= 3) break;
    }
    const box = scroller();
    if (box) box.scrollTop = 0;
    await sleep(600);

    const found = new Map();
    const collect = () => { for (const p of cards()) found.set(p.product_id, p); };
    let quiet = 0;
    for (let step = 0; step < 1500 && found.size < CAP; step++) {
      collect();
      const size = found.size;
      // Scrolling up a little first makes the next batch load even when the list is already at its end.
      const target = scroller();
      if (target) { target.scrollTop = Math.max(0, target.scrollHeight - 700); await sleep(300); target.scrollTop = target.scrollHeight; }
      // A batch can take several seconds; go on as soon as it has arrived, give up after about 7 seconds without one.
      let grew = false;
      for (let wait = 0; wait < 24 && !grew; wait++) {
        await sleep(300);
        collect();
        grew = found.size > size;
      }
      state.counts[name] = found.size;
      quiet = grew ? 0 : quiet + 1;
      if (quiet >= 2) break;
    }
    for (const p of found.values()) {
      state.items.push({
        id: String(p.product_id),
        title: p.title,
        image: p.product_image?.url_list?.[0] ?? null,
        floor: p.price?.floor_price ?? null,
        ceil: p.price?.celling_price ?? null,
        sold: p.sales ?? null,
        rate: p.commission_rate ?? null,
        earn: p.earn_amount ?? null,
        shop: p.shop_info?.shop_name ?? null,
        rating: typeof p.product_rating === "number" ? p.product_rating : null,
        category: name,
      });
    }
    state.log.push(`${name}: ${found.size}`);
  }

  async function run() {
    for (const name of CATEGORIES) {
      state.current = name;
      await readCategory(name);
    }
    state.current = null;
    state.done = true;
    offer();
  }

  function offer() {
    const button = document.createElement("button");
    button.id = "pc-market-send";
    button.textContent = `Kirim ${state.items.length} produk ke Picnic Club`;
    button.style.cssText = "position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:2147483647;padding:14px 22px;border:0;border-radius:999px;background:#4f46e5;color:#fff;font-weight:700;font-size:14px;cursor:pointer";
    button.onclick = () => {
      const target = window.open(`${SITE}/userpanel/riset/impor-mcn`, "picnic-mcn");
      window.addEventListener("message", (event) => {
        if (event.origin !== SITE || event.data?.type !== "picnic-mcn-ready") return;
        target.postMessage({ type: "picnic-market-products", items: state.items }, SITE);
        state.sent = true;
      });
    };
    document.body.appendChild(button);
  }

  run().catch((error) => { state.log.push(String(error)); state.done = true; });
  return "mulai";
})();
