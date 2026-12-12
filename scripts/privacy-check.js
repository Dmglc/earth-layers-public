// scripts/privacy-check.js
// Runs before anything is published. Fails if a file in the site
// contains an email address, a phone number, or a word on the private list.
// The private list lives OUTSIDE this public repo (a GitHub Actions secret
// named PRIVATE_WORDS, comma separated), so the list itself never goes public.

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const SKIP = new Set([".git", "node_modules"]);
const TEXT = /\.(html|css|js|json|md|yml|txt|svg)$/i;

const words = (process.env.PRIVATE_WORDS || "")
  .split(",")
  .map((w) => w.trim())
  .filter(Boolean);

const patterns = [
  // Any email except GitHub's no-reply address.
  { name: "email address", re: /\b[\w.+-]+@(?!users\.noreply\.github\.com)[\w-]+\.[\w.-]+\b/g },
  { name: "phone number", re: /\b\d{3}[-. ]\d{3}[-. ]\d{4}\b/g },
  ...words.map((w) => ({ name: "private word", re: new RegExp(`(?<![\\w])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w])`, "gi") })),
];

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (TEXT.test(entry.name)) out.push(full);
  }
  return out;
}

let hits = 0;
for (const file of walk(ROOT)) {
  const text = fs.readFileSync(file, "utf8");
  for (const p of patterns) {
    for (const m of text.matchAll(p.re)) {
      hits++;
      // Say which file and what kind, but never print a private word back out.
      console.error(`${path.relative(ROOT, file)}: ${p.name}` + (p.name === "private word" ? "" : ` (${m[0]})`));
    }
  }
}

if (!words.length) console.log("Note: PRIVATE_WORDS is not set; only emails and phone numbers were checked.");
if (hits) {
  console.error(`Privacy check FAILED: ${hits} hit(s). Nothing was published.`);
  process.exit(1);
}
console.log("Privacy check passed.");
