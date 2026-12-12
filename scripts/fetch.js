// scripts/fetch.js
// Pulls the public feeds for each layer and saves them as small JSON files in data/.
// GitHub Actions runs this on a schedule (see .github/workflows/update.yml),
// so the site keeps updating while Dylen's own computer is off.
// No packages: only what ships with Node 20 or newer (fetch is built in).

const fs = require("fs");
const path = require("path");

const DATA = path.join(__dirname, "..", "data");
const UA = "earth-layers-public/0.1 (portfolio project; https://github.com/Dmglc)";

// ---------- small helpers ----------

async function getText(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res.text();
}

// Write the file only when the items really changed, so the repo
// is not flooded with commits that only move a timestamp.
function save(name, layer) {
  const file = path.join(DATA, name);
  let old = null;
  try {
    old = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    // first run: no old file yet
  }
  if (old && JSON.stringify(old.items) === JSON.stringify(layer.items)) {
    console.log(`${name}: no change`);
    return false;
  }
  fs.writeFileSync(file, JSON.stringify(layer, null, 2) + "\n");
  console.log(`${name}: ${layer.items.length} items saved`);
  return true;
}

// Turn "&amp;" and friends back into plain characters.
function decode(s) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

// ---------- Layer 1: GTA 6 news ----------
// Source: Rockstar Games' official YouTube channel feed (Atom XML).
// Rockstar's Newswire has no RSS feed, and its robots.txt shuts out bots,
// so the public channel feed is the clean, allowed source.
const ROCKSTAR_FEED =
  "https://www.youtube.com/feeds/videos.xml?channel_id=UC6VcWc1rAoWdBCM0JxrRQ3A";

// Algorithm: split the feed into <entry> blocks, pull three fields out of each,
// keep only the ones about GTA VI, newest first.
function parseFeed(xml) {
  const entries = xml.split("<entry>").slice(1); // piece 0 is the feed header
  return entries.map((block) => {
    const pick = (re) => (block.match(re) || [])[1] || "";
    return {
      title: decode(pick(/<title>([^<]*)<\/title>/)),
      link: decode(pick(/<link rel="alternate" href="([^"]*)"/)),
      date: pick(/<published>([^<]*)<\/published>/).slice(0, 10),
    };
  });
}

const IS_GTA6 = /grand theft auto vi\b|gta vi\b|gta 6|vice city|leonida/i;

async function gta6() {
  const xml = await getText(ROCKSTAR_FEED);
  const items = parseFeed(xml)
    .filter((e) => IS_GTA6.test(e.title))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 10);
  return {
    layer: "GTA 6 news",
    source: "Rockstar Games, official YouTube channel feed",
    sourceUrl: "https://www.youtube.com/@RockstarGames",
    updated: new Date().toISOString(),
    items,
  };
}

// ---------- Layer 2: Massachusetts rule changes ----------
// Source: the Massachusetts Legislature Public API (malegislature.gov/api).
// Session laws are the acts that actually became law this year.
// Only titles, status and a link are kept: the full text stays on their site.

async function maLaws() {
  // On January 1 the new year has no laws yet, so fall back to last year.
  let year = new Date().getFullYear();
  let all = JSON.parse(await getText(`https://malegislature.gov/api/SessionLaws/${year}`));
  if (all.length === 0) {
    year -= 1;
    all = JSON.parse(await getText(`https://malegislature.gov/api/SessionLaws/${year}`));
  }
  const num = (c) => parseInt(String(c).replace(/\D/g, ""), 10) || 0;
  const items = all
    .sort((a, b) => num(b.ChapterNumber) - num(a.ChapterNumber)) // newest chapter first
    .slice(0, 10)
    .map((law) => ({
      title: law.Title,
      chapter: `Chapter ${law.ChapterNumber} of ${year}`,
      status: law.Status,
      link: `https://malegislature.gov/Laws/SessionLaws/${law.Type || "Acts"}/${year}/Chapter${law.ChapterNumber}`,
    }));
  return {
    layer: "Massachusetts rule changes",
    source: "Massachusetts Legislature Public API, session laws",
    sourceUrl: "https://malegislature.gov/api/swagger/index.html",
    updated: new Date().toISOString(),
    items,
  };
}

// ---------- run every layer; one failure never wipes the others ----------

async function main() {
  fs.mkdirSync(DATA, { recursive: true });
  const layers = [
    ["gta6.json", gta6],
    ["ma-laws.json", maLaws],
  ];
  let failed = 0;
  for (const [file, run] of layers) {
    try {
      const layer = await run();
      if (layer.items.length === 0) throw new Error("feed came back empty");
      save(file, layer);
    } catch (err) {
      failed++;
      console.error(`${file}: kept the last good copy (${err.message})`);
    }
  }
  // status.json changes on every run, so "last checked" on the page is always true
  // and the repo shows activity every day (GitHub pauses schedules after 60 quiet days).
  fs.writeFileSync(
    path.join(DATA, "status.json"),
    JSON.stringify({ checked: new Date().toISOString(), failed }, null, 2) + "\n"
  );
  // Exit with an error only if every layer failed, so a red X means something.
  if (failed === layers.length) process.exit(1);
}

main();
