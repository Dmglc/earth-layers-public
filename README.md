# Earth Layers (public)

A self-updating site, drawn as a cutaway of the Earth. Each layer is one working part of the system:

| Layer | Part of the system | Files |
|---|---|---|
| Atmosphere | Live public feeds (GTA 6 news, Massachusetts session laws) | `scripts/fetch.js`, `data/*.json` |
| Crust | The page | `index.html`, `css/site.css`, `js/app.js` |
| Mantle | Daily automation on GitHub's machines | `.github/workflows/update.yml` |
| Outer core | The algorithms: parse, filter, sort, compare | `scripts/fetch.js` |
| Inner core | Privacy check before anything is published | `scripts/privacy-check.js` |

Each layer has a "How it works" page in `layers/`.

## Run it on your own computer
```
node scripts/fetch.js          # pull the feeds into data/
node scripts/privacy-check.js  # must say "passed"
python -m http.server 4330 --bind 127.0.0.1
```
Then open http://127.0.0.1:4330

No packages to install. Node 20 or newer.

## Sources
- Rockstar Games official YouTube channel feed. Titles and links only.
- [Massachusetts Legislature Public API](https://malegislature.gov/api/swagger/index.html), `/SessionLaws/{year}`. Titles, status and links only.

Not affiliated with Rockstar Games or the Massachusetts Legislature.
