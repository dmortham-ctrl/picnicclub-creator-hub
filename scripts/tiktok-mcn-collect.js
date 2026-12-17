// Runs in the browser on TikTok Shop Partner Center > Affiliate products > Product rankings (signed in as the MCN).
// It reads the three ranking tabs (Bestsellers = monthly sales, Top-rated = positive ratings, Trending = 7 days), for every
// category tab and page, then offers a button that opens picnicclub.id and hands the rows to the import page.
// It only switches tabs and pages: it never presses "Add" or "Contact", and copies no shop contact details.
(() => {
  const SITE = "https://picnicclub.id";
  const PAGES = 5;
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const state = (window.__pcMcn = { items: [], log: [], done: false });

  const records = () =>
    [...document.querySelectorAll("tbody tr")]
      .map((row) => {
        const key = Object.keys(row).find((name) => name.startsWith("__reactFiber"));
        for (let node = row[key], hops = 0; node && hops < 12; node = node.return, hops++) {
          if (node.memoizedProps?.record?.product_id) return node.memoizedProps.record;
        }
        return null;
      })
      .filter(Boolean);
  const leaf = (text) => [...document.querySelectorAll("div,span")].find((el) => el.children.length <= 2 && el.textContent.trim() === text);
  const signature = () => records().slice(0, 3).map((r) => r.product_id + r.metrics).join("|");
  const salesHeading = () => [...document.querySelectorAll("thead th")][2]?.textContent.trim();
  // Waits for the table to change after a click; a tab that shows the same rows just times out.
  async function settle(before) {
    for (let i = 0; i < 16; i++) {
      await sleep(250);
      if (records().length && signature() !== before) break;
    }
    await sleep(350);
  }
  function categoryTabs() {
    const all = [...document.querySelectorAll("div,span")].find((el) => !el.children.length && el.textContent.trim() === "All");
    const list = all?.parentElement?.parentElement;
    return list ? [...list.children].map((el) => el.textContent.trim()).filter(Boolean) : ["All"];
  }

  async function run() {
    for (const [list, tab, heading] of [["bestsellers", "Bestsellers", "Monthly sales"], ["toprated", "Top-rated", "Positive ratings"], ["trending", "Trending", "7-day sales"]]) {
      let before = signature();
      leaf(tab)?.click();
      await settle(before);
      if (salesHeading() !== heading) {
        state.log.push(`${tab}: kolom "${salesHeading()}" bukan "${heading}", dilewati`);
        continue;
      }
      for (const category of categoryTabs()) {
        before = signature();
        leaf(category)?.click();
        await settle(before);
        let got = 0;
        for (let page = 1; page <= PAGES; page++) {
          const button = [...document.querySelectorAll("li.arco-pagination-item")].find((el) => el.textContent.trim() === String(page));
          if (!button) break;
          if (!button.className.includes("active")) {
            before = signature();
            button.click();
            await settle(before);
          }
          for (const r of records()) {
            state.items.push({
              id: String(r.product_id),
              title: r.title,
              image: r.cover_url ?? null,
              price: r.price?.format_price ?? null,
              sales: r.metrics ?? null,
              list,
              rank: r.rank ?? null,
              rate: r.commission_rate ?? null,
              shop: r.shop_info?.shop_name ?? null,
              shopId: r.shop_info?.seller_id ?? null,
              category,
            });
            got++;
          }
        }
        state.log.push(`${tab} / ${category}: ${got}`);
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
      const send = (event) => {
        if (event.origin !== SITE || event.data?.type !== "picnic-mcn-ready") return;
        target.postMessage({ type: "picnic-mcn-products", items: state.items }, SITE);
        state.sent = true;
      };
      window.addEventListener("message", send);
    };
    document.body.appendChild(button);
  }

  run().catch((error) => {
    state.log.push(String(error));
    state.done = true;
  });
  return "mulai";
})();
