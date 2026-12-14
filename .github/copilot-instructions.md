# GitHub Copilot Instructions - Earth Layers Public

## Public Repo Privacy Gate
- Run `node scripts/privacy-check.js` before every commit and push. Must pass with `0` hits.
- Never include personal street addresses, phone numbers, non-noreply email addresses, non-public handles, internal HR details, or private local file paths anywhere in this repository.
- Keep the `PRIVATE_WORDS` blocklist strictly outside this repository in GitHub Actions Secrets (never hardcode forbidden terms in code, comments, or instructions).

## Repo & Cron Discipline
- Daily GitHub Actions cron updates `data/status.json` and feed data on `main`. Always run `git pull --rebase origin main` before pushing.
- Never use `innerHTML` for fetched feed/XML data; use `textContent` and strict `https:` URL validation.
- Keep WCAG AA contrast across Dark and Light modes and preserve keyboard shortcuts (`1`-`5` Layer Inspector).
- No em dashes anywhere in copy.
