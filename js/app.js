// js/app.js
// Runs in the visitor's browser. Reads the JSON files the daily job wrote
// and fills in each layer. Text goes in with textContent, never innerHTML,
// so nothing in a feed can inject code into the page.

function el(tag, text, attrs = {}) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

function safeLink(url) {
  // Only plain web links: blocks "javascript:" and other tricks.
  return /^https:\/\//.test(url) ? url : "#";
}

function ago(iso) {
  const hours = Math.round((Date.now() - new Date(iso)) / 36e5);
  if (hours < 1) return "under an hour ago";
  if (hours < 48) return `${hours} hours ago`;
  return `${Math.round(hours / 24)} days ago`;
}

// status.json is rewritten on every daily run, even when no list changed.
const statusFile = fetch("data/status.json", { cache: "no-store" })
  .then((r) => (r.ok ? r.json() : null))
  .catch(() => null);

async function fill(id, file, describe) {
  const box = document.getElementById(id);
  const status = box.querySelector(".meta");
  try {
    const res = await fetch(file, { cache: "no-store" });
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    const list = el("ol");
    for (const item of data.items) {
      const li = el("li");
      li.append(el("a", item.title, { href: safeLink(item.link), rel: "noopener" }));
      li.append(el("div", describe(item), { class: "meta" }));
      list.append(li);
    }
    status.replaceWith(list);
    const checked = (await statusFile)?.checked || data.updated;
    const stamp = el("div", `Last checked ${ago(checked)} · list changed ${ago(data.updated)} · source: `, { class: "stamp" });
    stamp.append(el("a", data.source, { href: safeLink(data.sourceUrl), rel: "noopener" }));
    box.append(stamp);
  } catch (err) {
    status.textContent = "This layer could not load right now.";
  }
}

fill("gta6", "data/gta6.json", (i) => i.date);
fill("ma-laws", "data/ma-laws.json", (i) => `${i.chapter} · ${i.status}`);
