// js/app.js
// Runs in the visitor's browser. Reads the JSON files the daily job wrote
// and fills in each layer. Text goes in with textContent, never innerHTML,
// so nothing in a feed can inject code into the page.

(function () {
  "use strict";

  /* Theme toggle (zero cookies, zero storage) */
  var root = document.documentElement;
  var themeBtn = document.getElementById("theme-toggle");
  var themeLabel = document.getElementById("theme-label");
  if (themeBtn && themeLabel) {
    themeBtn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      themeLabel.textContent = next === "light" ? "DARK" : "LIGHT";
    });
  }

  /* Interactive 5-Layer Planetary Cutaway Inspector */
  var LAYERS = {
    atmosphere: {
      kicker: "LAYER 01 // ATMOSPHERE",
      badge: "LIVE PUBLIC FEEDS",
      title: "Official Public Data Sources",
      desc: "Pulls official Massachusetts Legislature session laws (JSON API) and Rockstar Games' official YouTube Atom XML feed with a named User-Agent, zero scraping of disallowed pages, and zero paid API keys.",
      file: "scripts/fetch.js",
      cost: "O(n) parse · fail-safe",
      href: "layers/ma-rules.html",
      linkText: "Open MA Rules walkthrough \u2192"
    },
    crust: {
      kicker: "LAYER 02 // CRUST",
      badge: "ZERO-FRAMEWORK FRONTEND",
      title: "Static Cutaway & XSS-Safe DOM",
      desc: "Hand-coded HTML, CSS, SVG, and vanilla JavaScript served over HTTPS on GitHub Pages. Every external headline is inserted via textContent (never innerHTML) and every URL is validated against https://.",
      file: "index.html · js/app.js",
      cost: "0 innerHTML · 0 trackers",
      href: "https://github.com/Dmglc/earth-layers-public/blob/main/js/app.js",
      linkText: "Inspect js/app.js on GitHub \u2192"
    },
    mantle: {
      kicker: "LAYER 03 // MANTLE",
      badge: "DAILY CRON AUTOMATION",
      title: "Unattended GitHub Actions Runner",
      desc: "Runs every morning on GitHub's cloud runners (6:17 AM Boston winter / 7:17 AM summer, UTC schedule) with no personal PC powered on. Commits data files only when real items change.",
      file: ".github/workflows/",
      cost: "Daily UTC · 0 empty diffs",
      href: "layers/gta6.html",
      linkText: "Open Atom XML walkthrough \u2192"
    },
    outer: {
      kicker: "LAYER 04 // OUTER CORE",
      badge: "DETERMINISTIC ALGORITHMS",
      title: "Parse, Filter, Numeric Sort & Diff",
      desc: "Turns text chapter strings into integers so Chapter 285 sorts ahead of Chapter 99, trims ~4.4 MB of legislative JSON down to ~3 KB of top-10 records, and falls back to last year on Jan 1.",
      file: "scripts/fetch.js",
      cost: "O(n log n) sort · < 1s",
      href: "layers/ma-rules.html",
      linkText: "Read sorting & diff code \u2192"
    },
    inner: {
      kicker: "LAYER 05 // INNER CORE",
      badge: "CI PRIVACY GATE",
      title: "Pre-Publish PII & Secret Blocker",
      desc: "Scans every text file in the repo before publishing for emails, phone numbers, and private words injected strictly via GitHub Actions PRIVATE_WORDS secrets. Any single match halts the deploy.",
      file: "scripts/privacy-check.js",
      cost: "Blocks publish on > 0 hits",
      href: "https://github.com/Dmglc/earth-layers-public/blob/main/scripts/privacy-check.js",
      linkText: "Read privacy-check.js on GitHub \u2192"
    }
  };
  var LAYER_ORDER = ["atmosphere", "crust", "mantle", "outer", "inner"];

  var svgLayers = document.querySelectorAll(".earth-layer");
  var pillBtns = document.querySelectorAll(".layer-pill");

  function selectLayer(key) {
    var info = LAYERS[key];
    if (!info) return;
    svgLayers.forEach(function (g) {
      g.classList.toggle("is-active", g.getAttribute("data-layer") === key);
    });
    pillBtns.forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-layer") === key);
    });
    var set = function (id, val) {
      var node = document.getElementById(id);
      if (node) node.textContent = val;
    };
    set("insp-kicker", info.kicker);
    set("insp-badge", info.badge);
    set("insp-title", info.title);
    set("insp-desc", info.desc);
    set("insp-file", info.file);
    set("insp-cost", info.cost);
    var link = document.getElementById("insp-link");
    if (link) {
      link.href = info.href;
      link.textContent = info.linkText;
      if (/^https:\/\//.test(info.href)) {
        link.target = "_blank";
        link.rel = "noopener";
      } else {
        link.removeAttribute("target");
        link.removeAttribute("rel");
      }
    }
  }

  svgLayers.forEach(function (g) {
    g.addEventListener("click", function () { selectLayer(g.getAttribute("data-layer")); });
    g.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectLayer(g.getAttribute("data-layer"));
      }
    });
  });

  pillBtns.forEach(function (b) {
    b.addEventListener("click", function () { selectLayer(b.getAttribute("data-layer")); });
  });

  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    var idx = Number(e.key) - 1;
    if (idx >= 0 && idx < LAYER_ORDER.length) selectLayer(LAYER_ORDER[idx]);
  });

  /* Safe DOM helpers (strictly textContent, never innerHTML) */
  function el(tag, text, attrs) {
    var node = document.createElement(tag);
    if (text) node.textContent = text;
    if (attrs) {
      Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    }
    return node;
  }

  function safeLink(url) {
    return /^https:\/\//.test(url || "") ? url : "#";
  }

  function ago(iso) {
    var hours = Math.max(0, Math.round((Date.now() - new Date(iso)) / 36e5));
    if (hours < 1) return "under an hour ago";
    if (hours < 48) return hours + " hours ago";
    return Math.round(hours / 24) + " days ago";
  }

  var statusFile = fetch("data/status.json", { cache: "no-store" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .catch(function () { return null; });

  statusFile.then(function (st) {
    if (!st) return;
    var checked = st.checked;
    var failed = typeof st.failed === "number" ? st.failed : 0;
    var pill = document.getElementById("cron-pill");
    var hudC = document.getElementById("hud-checked");
    var hudSub = document.getElementById("hud-checked-sub");
    var hudF = document.getElementById("hud-failed");
    if (pill && checked) pill.textContent = "CHECKED " + ago(checked).toUpperCase() + " · " + failed + " FAILED";
    if (hudC && checked) hudC.textContent = ago(checked);
    if (hudSub && checked) hudSub.textContent = "UTC " + String(checked).slice(0, 16).replace("T", " ");
    if (hudF) hudF.textContent = String(failed);
  });

  function renderList(listEl, items, describe, query) {
    while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
    var q = (query || "").trim().toLowerCase();
    var filtered = q
      ? items.filter(function (it) {
          var hay = ((it.title || "") + " " + describe(it)).toLowerCase();
          return hay.indexOf(q) !== -1;
        })
      : items;

    if (!filtered.length) {
      var empty = el("li");
      empty.append(el("span", "--", { class: "item-idx" }));
      empty.append(el("div", "No matching items.", { class: "item-body meta" }));
      listEl.append(empty);
      return 0;
    }

    filtered.forEach(function (item, i) {
      var li = el("li");
      var idxStr = (i + 1 < 10 ? "0" : "") + (i + 1);
      li.append(el("span", idxStr, { class: "item-idx num" }));
      var body = el("div", null, { class: "item-body" });
      body.append(el("a", item.title, { href: safeLink(item.link), target: "_blank", rel: "noopener" }));
      body.append(el("div", describe(item), { class: "meta" }));
      li.append(body);
      listEl.append(li);
    });
    return filtered.length;
  }

  async function fill(id, file, describe) {
    var box = document.getElementById(id);
    if (!box) return;
    var status = box.querySelector(".meta");
    var input = box.querySelector('.filter-input[data-filter="' + id + '"]');
    var countEl = box.querySelector('.filter-count[data-count="' + id + '"]');

    try {
      var res = await fetch(file, { cache: "no-store" });
      if (!res.ok) throw new Error(res.status);
      var data = await res.json();
      var list = el("ol");
      var shown = renderList(list, data.items || [], describe, "");
      if (countEl) countEl.textContent = shown + " ITEMS";
      status.replaceWith(list);

      if (input) {
        input.addEventListener("input", function () {
          var n = renderList(list, data.items || [], describe, input.value);
          if (countEl) countEl.textContent = n + " / " + (data.items || []).length;
        });
      }

      var st = await statusFile;
      var checked = (st && st.checked) || data.updated;
      var stamp = el("div", "Last checked " + ago(checked) + " · list changed " + ago(data.updated) + " · source: ", { class: "stamp" });
      stamp.append(el("a", data.source, { href: safeLink(data.sourceUrl), target: "_blank", rel: "noopener" }));
      box.append(stamp);
    } catch (err) {
      if (status) status.textContent = "This layer could not load right now.";
    }
  }

  fill("gta6", "data/gta6.json", function (i) { return i.date; });
  fill("ma-laws", "data/ma-laws.json", function (i) { return i.chapter + " · " + i.status; });
})();
