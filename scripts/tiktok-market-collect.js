// Runs in the browser on TikTok Shop Partner Center > Affiliate products > Product Marketplace > Partner products
// (signed in as the MCN). For each category that the ranking pages do not offer, it picks the category in the
// Marketplace's own filter, loads the list page by page until it ends and reads every product, then offers a button
// that opens picnicclub.id and hands the products to the import page. It only changes the category filter and
// loads more of the list: it never presses "Add", "Copy link" or "Contact". The Marketplace has no ranking; the import page orders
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
  const signature = () => cards().slice(0, 6).map((p) => p.product_id).join("|");

  // The list component keeps every product loaded so far and the function that loads a page. Calling that function
  // directly loads the next batch without scrolling, so it also works while the tab is in the background.
  function listState() {
    const img = [...document.querySelectorAll("img")].find(productOf);
    if (!img) return null;
    for (let node = fiberOf(img); node; node = node.return) {
      const props = node.memoizedProps;
      if (!props || typeof props !== "object" || !("setProductPoolCurrency" in props)) continue;
      let list = null;
      let load = null;
      for (let hook = node.memoizedState; hook; hook = hook.next) {
        const value = hook.memoizedState;
        if (!list && Array.isArray(value) && value.length && value[0]?.product_id) list = value;
        if (!load && Array.isArray(value) && typeof value[0] === "function" && /currentPage/.test(value[0].toString())) load = value[0];
      }
      return list && load ? { list, load, props } : null;
    }
    return null;
  }

  async function readCategory(name) {
    const filter = cascader();
    const option = filter?.options.find((o) => o.name === name);
    if (!option) { state.log.push(`${name}: kategori tidak ada di filter`); return; }
    const before = signature();
    filter.onChange([[option.category_id]], [[option]]);
    // The list reloads; wait until it shows other products (or, for an empty category, nothing) and has settled.
    let last = "";
    let same = 0;
    for (let i = 0; i < 80; i++) {
      await sleep(250);
      const now = signature();
      if (!now || (now === before && i < 24)) continue;
      same = now === last ? same + 1 : 0;
      last = now;
      if (same >= 3) break;
    }
    await sleep(600);

    let quiet = 0;
    for (let step = 0; step < 1500; step++) {
      const current = listState();
      if (!current) break;
      const size = current.list.length;
      if (size >= CAP) break;
      current.load({ currentPage: Math.floor(size / 15) + 1, search: current.props.searchParams, filter: current.props.filters });
      let grew = false;
      for (let wait = 0; wait < 40 && !grew; wait++) {
        await sleep(250);
        grew = (listState()?.list.length ?? 0) > size;
      }
      state.counts[name] = listState()?.list.length ?? size;
      quiet = grew ? 0 : quiet + 1;
      if (quiet >= 2) break;
    }

    // The server's order shifts while pages load, so a product can come twice: keep one of each.
    const found = new Map();
    for (const p of listState()?.list ?? []) found.set(p.product_id, p);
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
