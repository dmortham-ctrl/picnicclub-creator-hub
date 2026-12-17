// Runs in the browser on TikTok Shop Partner Center > Affiliate products > Product rankings (signed in as the MCN).
// It reads the three ranking tabs (Bestsellers = monthly sales, Top-rated = positive ratings, Trending = 7 days), for
// every category, sub-category and page, then offers a button that opens picnicclub.id and hands the rows to the
// import page. It only switches tabs, categories and pages: it never presses "Add" or "Contact", and copies no shop
// contact details. A full run takes about half an hour. Finished lists are kept in IndexedDB, so if the dashboard
// reloads itself, running this again carries on where it was; delete the database "pcTikTok" after the import.
(() => {
  const SITE = "https://picnicclub.id";
  const LISTS = [["bestsellers", "Bestsellers", "Monthly sales"], ["toprated", "Top-rated", "Positive ratings"], ["trending", "Trending", "7-day sales"]];
  // The dashboard's category row, in its order.
  const CATEGORIES = ["All", "Beauty & Personal Care", "Womenswear & Underwear", "Modest Fashion", "Menswear & Underwear", "Food & Beverages", "Home Supplies", "Baby & Maternity", "Phones & Electronics", "Kitchenware", "Luggage & Bags"];
  const PAGES = 5;
  const state = (window.__pcMcn = { items: [], seen: [], log: [], done: false });

  // Timers inside a worker keep their pace when the tab is in the background.
  const worker = new Worker(URL.createObjectURL(new Blob(["onmessage=e=>setTimeout(()=>postMessage(e.data.id),e.data.ms)"], { type: "text/javascript" })));
  const waiting = new Map();
  let ticket = 0;
  worker.onmessage = (event) => { waiting.get(event.data)?.(); waiting.delete(event.data); };
  const sleep = (ms) => new Promise((resolve) => { waiting.set(++ticket, resolve); worker.postMessage({ id: ticket, ms }); });

  // The other tabs' panes stay in the page, off to the side: only what is on screen counts.
  const onScreen = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= innerWidth + 40; };
  const all = (selector) => [...document.querySelectorAll(selector)].filter(onScreen);
  const find = (text, maxChildren = 0) => all("div,span").find((el) => el.children.length <= maxChildren && el.textContent.trim() === text);
  // The table's own data holds the whole page, also the rows that have not been drawn yet.
  function pageData() {
    const row = all("tbody tr").find((tr) => tr.querySelector("img"));
    const key = row && Object.keys(row).find((name) => name.startsWith("__reactFiber"));
    for (let node = key && row[key], hops = 0; node && hops < 30; node = node.return, hops++) {
      const data = node.memoizedProps?.data;
      if (Array.isArray(data) && data[0]?.product_id) return data;
    }
    return [];
  }
  const signature = () => pageData().map((r) => r.product_id + r.metrics).join("|");
  // Waits until the table differs from before the click (or clearly will not) and has stopped changing.
  async function settle(before) {
    let last = "";
    let same = 0;
    for (let i = 0; i < 48; i++) {
      await sleep(250);
      const now = signature();
      if (!now || (now === before && i < 24)) continue;
      same = now === last ? same + 1 : 0;
      last = now;
      if (same >= 2) return;
    }
  }
  async function press(element) {
    const before = signature();
    element.click();
    await settle(before);
  }
  // The row of category names; the names change once a sub-category is picked, so it is addressed by position.
  const categoryRow = () => [...(find("All")?.parentElement?.parentElement?.children ?? [])];
  const leaf = (el) => [...el.querySelectorAll("div,span")].find((node) => node.children.length === 0 && node.textContent.trim()) ?? el;
  // Walks up from a category's name to the component whose props pass the test.
  function above(el, test) {
    const key = Object.keys(el).find((name) => name.startsWith("__reactFiber"));
    for (let node = el[key], hops = 0; node && hops < 30; node = node.return, hops++) if (node.memoizedProps && test(node.memoizedProps)) return node.memoizedProps;
    return null;
  }
  // Its dropdown of sub-categories: the options, and the handler a click on one of them calls.
  const dropdown = (index) => above(leaf(categoryRow()[index]), (p) => p.options && p.onChange && p.triggerElement);
  const chosen = (index) => above(leaf(categoryRow()[index]), (p) => p.selectedCategory !== undefined)?.selectedCategory;

  const open = () => new Promise((resolve, reject) => {
    const request = indexedDB.open("pcTikTok", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("done", { keyPath: "key" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const idb = (db, mode, action) => new Promise((resolve, reject) => {
    const request = action(db.transaction("done", mode).objectStore("done"));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  async function readPages(list, category, sub) {
    const got = [];
    for (let page = 1; page <= PAGES; page++) {
      const number = all("li.arco-pagination-item").find((el) => el.textContent.trim() === String(page));
      // A short ranking may have no pager at all; its one page is still read.
      if (!number && page > 1) break;
      if (number && !number.className.includes("active")) await press(number);
      for (const r of pageData()) got.push({ id: String(r.product_id), title: r.title, image: r.cover_url ?? null, price: r.price?.format_price ?? null, sales: r.metrics ?? null, list, rank: r.rank ?? null, rate: r.commission_rate ?? null, shop: r.shop_info?.shop_name ?? null, shopId: r.shop_info?.seller_id ?? null, category, sub });
    }
    return got;
  }

  async function run() {
    const db = await open();
    const cached = new Map((await idb(db, "readonly", (store) => store.getAll())).filter((row) => Date.now() - row.at < 12 * 3600_000).map((row) => [row.key, row.items]));
    async function keep(key, read) {
      let items = cached.get(key);
      if (!items) {
        items = await read();
        if (!items) return;
        if (items.length) await idb(db, "readwrite", (store) => store.put({ key, items, at: Date.now() }));
      }
      state.items.push(...items);
      state.seen.push(key);
      state.log.push(`${key}: ${items.length}`);
    }
    for (const [list, tab, heading] of LISTS) {
      const button = find(tab, 2);
      if (button) await press(button);
      // The tab's pane slides in and can take a while; its column heading tells when it is there.
      const shownHeading = () => all("thead th")[2]?.textContent.trim();
      for (let i = 0; i < 80 && shownHeading() !== heading; i++) await sleep(250);
      await sleep(800);
      if (shownHeading() !== heading) { state.log.push(`${tab}: kolom tidak cocok, dilewati`); continue; }
      for (let index = 0; index < CATEGORIES.length; index++) {
        const category = CATEGORIES[index];
        if (!categoryRow()[index]) { state.log.push(`${list}|${category}: tombol tidak terlihat`); continue; }
        if (index === 0) {
          await keep(`${list}|All|`, async () => { await press(leaf(categoryRow()[0])); return readPages(list, "All", null); });
          continue;
        }
        const options = dropdown(index)?.options ?? [];
        if (!options.length) { state.log.push(`${list}|${category}: daftar sub kategori tidak ada`); continue; }
        const subValues = options.slice(1).map((o) => o.value);
        for (const [n, option] of options.entries()) {
          const sub = n === 0 ? null : String(option.label?.props?.children ?? "").trim();
          await keep(`${list}|${category}|${sub ?? ""}`, async () => {
            const before = signature();
            dropdown(index).onChange(option.value, option);
            await settle(before);
            const now = chosen(index);
            const right = now?.levelFirst === options[0].value && (n === 0 ? !subValues.includes(now.levelSecond) : now.levelSecond === option.value);
            if (!right) { state.log.push(`${list}|${category}|${sub ?? ""}: pilihan tidak berpindah`); return null; }
            return readPages(list, category, sub);
          });
        }
      }
    }
    state.done = true;
    offer();
  }

  function offer() {
    const button = document.createElement("button");
    button.id = "pc-mcn-send";
    button.textContent = `Kirim ${state.items.length} baris ke Picnic Club`;
    button.style.cssText = "position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:2147483647;padding:14px 22px;border:0;border-radius:999px;background:#4f46e5;color:#fff;font-weight:700;font-size:14px;cursor:pointer";
    button.onclick = () => {
      const target = window.open(`${SITE}/userpanel/riset/impor-mcn`, "picnic-mcn");
      window.addEventListener("message", (event) => {
        if (event.origin !== SITE || event.data?.type !== "picnic-mcn-ready") return;
        target.postMessage({ type: "picnic-mcn-products", items: state.items }, SITE);
        state.sent = true;
      });
    };
    document.body.appendChild(button);
  }

  run().catch((error) => { state.log.push(String(error)); state.done = true; });
  return "mulai";
})();
