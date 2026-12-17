// Runs in the browser on Shopee MCN Program > Produk > Leaderboard Produk (signed in as the MCN).
// It reads both tabs (Trending = sales increase over 7 days, Terlaris = units sold in 30 days) for every platform,
// category and page, then offers a button that opens picnicclub.id and hands the rows to the import page. It only
// switches tabs, filters and pages: it never presses "Salin Link" or "Lihat Rincian Penawaran".
// A full run takes about an hour. Finished categories are kept in IndexedDB, so running it again after a reload
// continues where it stopped; delete the database "pcShopee" once the rows are imported.
(() => {
  const SITE = "https://picnicclub.id";
  const TABS = [["naik", "Trending", "Peningkatan Penjualan", "7 Hari"], ["terlaris", "Terlaris", "Total Barang Terjual", "30 Hari"]];
  // [our key, the "Platform" chip]. All of them go in one delivery: an import replaces a product's rankings.
  const CHANNELS = [["", "Semua"], ["live", "Shopee Live"], ["video", "Shopee Video"], ["sosial", "Media Sosial"]];
  const PAGES = 10;
  const state = (window.__pcShopee = { items: [], seen: [], log: [], done: false });

  // Timers inside a worker keep their pace when the tab is in the background.
  const worker = new Worker(URL.createObjectURL(new Blob(["onmessage=e=>setTimeout(()=>postMessage(e.data.id),e.data.ms)"], { type: "text/javascript" })));
  const waiting = new Map();
  let ticket = 0;
  worker.onmessage = (event) => { waiting.get(event.data)?.(); waiting.delete(event.data); };
  const sleep = (ms) => new Promise((resolve) => { waiting.set(++ticket, resolve); worker.postMessage({ id: ticket, ms }); });

  const shown = (el) => el.getClientRects().length > 0;
  const all = (selector) => [...document.querySelectorAll(selector)].filter(shown);
  const byText = (selector, text) => all(selector).find((el) => el.textContent.trim() === text);
  const rows = () => all("tbody tr").filter((tr) => tr.querySelector("img"));
  const heading = () => all("thead th")[2]?.textContent.trim() ?? "";

  // The table component's own data: exact figures that the cells only show rounded.
  function pageData() {
    const row = rows()[0];
    const key = row && Object.keys(row).find((name) => name.startsWith("__reactFiber"));
    for (let node = key && row[key], hops = 0; node && hops < 20; node = node.return, hops++) {
      const data = node.memoizedProps?.data;
      if (Array.isArray(data) && data[0]?.itemId) return data;
    }
    return [];
  }
  const signature = () => pageData().map((r) => `${r.itemId}:${r.sold}`).join("|");
  // Waits until the table differs from before the click (or clearly will not) and has stopped changing. An empty
  // table is usually still loading, so it only counts after eight seconds.
  async function settle(before) {
    let last = "";
    let same = 0;
    for (let i = 0; i < 40; i++) {
      await sleep(250);
      const now = signature();
      if ((!now && i < 32) || (now === before && i < 14)) continue;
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
  const categoryButtons = () => [...(byText("button", "Perlengkapan Rumah")?.closest(".expand-chips")?.querySelectorAll("button") ?? [])];
  // "Semua" is also a category and a price chip, so platform chips are looked up next to "Shopee Live".
  const channelButton = (label) => [...(byText("button", "Shopee Live")?.parentElement.querySelectorAll("button") ?? [])].find((b) => b.textContent.trim() === label);

  // Finished categories survive a reload (entries older than 12 hours are ignored).
  const open = () => new Promise((resolve, reject) => {
    const request = indexedDB.open("pcShopee", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("done", { keyPath: "key" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const idb = (db, mode, action) => new Promise((resolve, reject) => {
    const request = action(db.transaction("done", mode).objectStore("done"));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  function readPage(list, channel, category) {
    const trs = rows();
    return pageData().map((r, index) => {
      const card = r.batchItemForItemCardFull ?? {};
      // The cells hold the figures as the dashboard words them ("24,1RB", "3%").
      const tds = [...(trs[index]?.querySelectorAll("td") ?? [])].map((td) => td.textContent.trim());
      return {
        id: String(r.itemId), shopId: String(r.shopId), title: card.name ?? "", image: card.image ?? null,
        price: card.price == null ? null : String(card.price), sold: r.sold == null ? null : String(r.sold),
        value: tds[2] ?? null, rate: tds[3] ?? null, shop: r.shopInfo?.name ?? null,
        rating: card.itemRating?.ratingStar ?? null, reviews: card.cmtCount ?? null, list, channel, rank: r.rank ?? null, category,
      };
    });
  }

  async function readCategory(list, channel, name) {
    const items = [];
    for (let page = 1; page <= PAGES; page++) {
      const number = byText("li.eds-react-pagination-pager__page", String(page));
      // A short ranking may have no pager at all; its one page is still read.
      if (!number && page > 1) break;
      if (number && !number.className.includes("active")) {
        await press(number);
        const after = byText("li.eds-react-pagination-pager__page", String(page));
        if (after && !after.className.includes("active")) break;
      }
      let read = readPage(list, channel, name);
      if (!read.length && page === 1) { await sleep(2000); read = readPage(list, channel, name); }
      items.push(...read);
      await sleep(250);
    }
    return items;
  }

  async function run() {
    const db = await open();
    const cached = new Map((await idb(db, "readonly", (store) => store.getAll())).filter((row) => Date.now() - row.at < 12 * 3600_000).map((row) => [row.key, row.items]));
    for (const [list, tab, column, period] of TABS) {
      const header = byText(".eds-react-tabs-tab", tab);
      if (header) await press(header);
      await sleep(1000);
      const more = byText("div,span", "Selengkapnya");
      if (more) more.click();
      const periodButton = byText("button", period);
      if (periodButton) await press(periodButton);
      if (!heading().startsWith(column)) { state.log.push(`${tab}: kolom "${heading()}" tidak cocok, dilewati`); continue; }
      const names = categoryButtons().map((b) => b.textContent.trim());
      for (const [channel, label] of CHANNELS) {
        for (const name of names) {
          const key = `${list}|${channel}|${name}`;
          let items = cached.get(key);
          if (!items) {
            channelButton(label)?.click();
            await sleep(200);
            const chip = categoryButtons().find((b) => b.textContent.trim() === name);
            if (!chip) { state.log.push(`${key}: tombol tidak ada`); continue; }
            chip.click();
            await sleep(300);
            const apply = byText("button", "Atur");
            if (apply) await press(apply);
            if (!channelButton(label)?.className.includes("--primary")) { state.log.push(`${key}: platform tidak terpilih`); continue; }
            items = await readCategory(list, channel, name);
            if (items.length) await idb(db, "readwrite", (store) => store.put({ key, items, at: Date.now() }));
          }
          state.items.push(...items);
          state.seen.push(key);
          state.log.push(`${key}: ${items.length}`);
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
