// Runs in the browser on TikTok Shop Partner Center > Affiliate products > Product rankings (signed in as the MCN).
// It reads the three ranking tabs (Bestsellers = monthly sales, Top-rated = positive ratings, Trending = 7 days), for
// every category and page, then offers a button that opens picnicclub.id and hands the rows to the import page.
// It only switches tabs and pages: it never presses "Add" or "Contact", and copies no shop contact details.
// Progress is kept in localStorage, so if the dashboard reloads itself, running this again carries on where it was.
// To start over: localStorage.removeItem("pcMcn").
(() => {
  const SITE = "https://picnicclub.id";
  const LISTS = [["bestsellers", "Bestsellers", "Monthly sales"], ["toprated", "Top-rated", "Positive ratings"], ["trending", "Trending", "7-day sales"]];
  const PAGES = 5;
  const state = (window.__pcMcn = { ...JSON.parse(localStorage.getItem("pcMcn") || '{"items":[],"seen":[]}'), log: [], done: false });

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
      if (!now || (now === before && i < 16)) continue;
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
  function categories() {
    const list = find("All")?.parentElement?.parentElement;
    return list ? [...list.children].map((el) => el.textContent.trim()).filter(Boolean) : ["All"];
  }

  async function run() {
    for (const [list, tab, heading] of LISTS) {
      const button = find(tab, 2);
      if (button) await press(button);
      await sleep(800);
      if (all("thead th")[2]?.textContent.trim() !== heading) { state.log.push(`${tab}: kolom tidak cocok, dilewati`); continue; }
      for (const category of categories()) {
        const key = `${list}|${category}`;
        if (state.seen.includes(key)) continue;
        const target = find(category);
        if (!target) { state.log.push(`${key}: tombol tidak terlihat`); continue; }
        await press(target);
        const got = [];
        for (let page = 1; page <= PAGES; page++) {
          const number = all("li.arco-pagination-item").find((el) => el.textContent.trim() === String(page));
          if (!number) break;
          if (!number.className.includes("active")) await press(number);
          for (const r of pageData()) got.push({ id: String(r.product_id), title: r.title, image: r.cover_url ?? null, price: r.price?.format_price ?? null, sales: r.metrics ?? null, list, rank: r.rank ?? null, rate: r.commission_rate ?? null, shop: r.shop_info?.shop_name ?? null, shopId: r.shop_info?.seller_id ?? null, category });
        }
        state.items.push(...got);
        state.seen.push(key);
        localStorage.setItem("pcMcn", JSON.stringify({ items: state.items, seen: state.seen }));
        state.log.push(`${key}: ${got.length}`);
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
      const target = window.open(`${SITE}/superadmin/riset/impor-mcn`, "picnic-mcn");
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
