// Runs in the browser on TikTok Shop Seller Center > Produk > Produk potensial > Kata kunci trending
// (https://seller-id.tokopedia.com/product/opportunity?tab=trending_keywords, signed in as the shop's owner).
// The list loads as it is scrolled, so the script scrolls to the end and reads every row (the keyword, its
// categories, source, how often it is searched and how many products are on offer), then offers a button that opens
// picnicclub.id and hands the rows to the import page. It only scrolls and reads: it never presses "Lihat detail",
// "Tambah produk serupa" or the bookmark. A run takes about two minutes.
(() => {
  const SITE = "https://picnicclub.id";
  const state = (window.__pcKeywords = { items: [], log: [], done: false });

  // Timers inside a worker keep their pace when the tab is in the background.
  const worker = new Worker(URL.createObjectURL(new Blob(["onmessage=e=>setTimeout(()=>postMessage(e.data.id),e.data.ms)"], { type: "text/javascript" })));
  const waiting = new Map();
  let ticket = 0;
  worker.onmessage = (event) => { waiting.get(event.data)?.(); waiting.delete(event.data); };
  const sleep = (ms) => new Promise((resolve) => { waiting.set(++ticket, resolve); worker.postMessage({ id: ticket, ms }); });

  const rows = () => [...document.querySelectorAll(".core-table-tr")].filter((row) => row.querySelector("img") && row.getClientRects().length > 0);
  const scroller = () =>
    [...document.querySelectorAll("*")]
      .filter((el) => el.scrollHeight > el.clientHeight + 50 && getComputedStyle(el).overflowY !== "visible")
      .sort((a, b) => b.scrollHeight - a.scrollHeight)[0] || document.scrollingElement;

  // The table component's own record: exact figures that the cells show rounded ("3.7k+").
  function record(row) {
    const key = Object.keys(row).find((name) => name.startsWith("__reactFiber"));
    for (let node = key && row[key], hops = 0; node && hops < 12; node = node.return, hops++) {
      const value = node.memoizedProps?.record;
      if (value?.lead_id) return value;
    }
    return null;
  }

  function read(row) {
    const data = record(row);
    if (!data) return null;
    const cells = [...row.children];
    // Cell 1 is "# keyword" followed by badges such as "Pencarian teratas"; cell 4 is the source.
    const lines = (cells[1]?.innerText ?? "").split("\n").map((line) => line.trim()).filter(Boolean);
    return {
      id: String(data.lead_id),
      name: data.lead_name || lines[0]?.replace(/^#\s*/, ""),
      level1: data.level1_cate_name,
      level2: data.level2_cate_name,
      level3: data.level3_cate_name,
      searchVolume: data.search_volume,
      activeProducts: data.online_products,
      source: cells[4]?.innerText.trim() || null,
      tags: lines.slice(1),
      images: [...row.querySelectorAll("img")].map((img) => img.src).filter((src) => src.startsWith("https://")),
    };
  }

  const seen = new Map();
  const grab = () => {
    for (const row of rows()) {
      const item = read(row);
      if (item && !seen.has(item.id)) seen.set(item.id, item);
    }
  };

  async function run() {
    const box = scroller();
    box.scrollTop = 0;
    await sleep(1500);
    let stable = 0;
    let before = 0;
    for (let step = 0; stable < 10 && step < 600; step++) {
      grab();
      box.scrollTop += 450;
      await sleep(700);
      grab();
      stable = seen.size === before ? stable + 1 : 0;
      before = seen.size;
    }
    // Rows are kept in the order they first appeared, which is the page's order (most searched first).
    state.items = [...seen.values()];
    state.log.push(`${state.items.length} kata kunci`);
    state.done = true;
    offer();
  }

  function offer() {
    const button = document.createElement("button");
    button.id = "pc-keyword-send";
    button.textContent = `Kirim ${state.items.length} kata kunci ke Picnic Club`;
    button.style.cssText = "position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:2147483647;padding:14px 22px;border:0;border-radius:999px;background:#4f46e5;color:#fff;font-weight:700;font-size:14px;cursor:pointer";
    button.onclick = () => {
      const target = window.open(`${SITE}/userpanel/riset/impor-mcn`, "picnic-mcn");
      window.addEventListener("message", (event) => {
        if (event.origin !== SITE || event.data?.type !== "picnic-mcn-ready") return;
        target.postMessage({ type: "picnic-keywords", items: state.items }, SITE);
        state.sent = true;
      });
    };
    document.body.appendChild(button);
  }

  run().catch((error) => { state.log.push(String(error)); state.done = true; });
  return "mulai";
})();
