# Julia Wolf PWA Publishing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish the Julia Wolf music page on GitHub Pages, refresh its official Apple Music catalog every six hours, and make it installable as a desktop/Android PWA.

**Architecture:** Static vanilla HTML/CSS/JS remains the application. A small Python standard-library updater fetches and validates Apple lookup results into a repository-relative `releases.json`; GitHub Actions publishes the static site and runs the updater on a six-hour schedule. The PWA uses a manifest and service worker to install, cache app files, and adopt new versions on launch.

**Tech Stack:** HTML, CSS, JavaScript, Python standard library, GitHub Actions, GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-22-julia-wolf-pwa-publishing-design.md`

## Global Constraints

- No frontend runtime dependencies.
- Catalog source is Apple Music's public iTunes Lookup endpoint for artist `1482698876`.
- Scheduled freshness interval is 6 hours (UTC).
- Preserve the last good `releases.json` if the source returns invalid/empty data or network failure.
- Never store credentials or tokens in repository files.
- PWA manifest includes 192px and 512px PNG icons and `display: standalone`.
- App must continue loading from the live Apple endpoint if the hosted catalog is unavailable.

## Review Focus

- Apple endpoint timeout/HTTP failure must preserve the last known catalog; tested in updater tests.
- Empty or malformed lookup response must not publish an empty catalog; tested in updater tests.
- GitHub Pages project subpath must resolve manifest, scripts, data, and service worker; verified from deployed URL.
- A service-worker update must not leave the installed app pinned to stale HTML; verify update behavior in browser.
- Site must remain usable if service-worker registration or local storage is unavailable; verify browser console and existing tests.

---

### Task 1: Fetch and validate release snapshot

**Files:**
- Create: `scripts/update_catalog.py`
- Create: `tests/test_update_catalog.py`
- Create: `releases.json`

**Interfaces:**
- Produces `fetch_catalog(opener=urlopen) -> list[dict]` and `main() -> int`.
- Records use the existing browser format: `title`, `artist`, `date`, `artwork`, `url`.

- [ ] Write tests for valid response normalization, unsafe/non-Julia records, empty/malformed data, and preserving an existing snapshot on fetch failure.
- [ ] Run `python -m unittest discover -s tests -p "test_*.py"`; confirm expected failures before implementation.
- [ ] Implement standard-library fetch with timeout, URL validation, newest-first sort, and atomic write only after successful nonempty validation.
- [ ] Run Python tests and verify generated JSON parses.

### Task 2: Load published catalog and installable PWA

**Files:**
- Modify: `app.js`
- Modify: `index.html`
- Modify: `README.md`
- Create: `manifest.webmanifest`
- Create: `sw.js`
- Create: `icons/icon-192.png`, `icons/icon-512.png`
- Test: `tests/` existing Node tests; browser smoke checks.

**Interfaces:**
- App first loads `./releases.json`, then keeps live Apple lookup as fallback/refresh.
- Service worker precaches only app shell; release JSON uses network-first caching so fresh snapshots replace stale data.

- [x] Add red-first Node tests for PWA manifest icons and registration links; unit tests pass after assets are added.
- [ ] Add manifest link, PWA install instructions, install button handling where supported, and service-worker registration with project-relative URLs.
- [x] Generate valid PNG icons at 192×192 and 512×512.
- [x] Run all Node tests and Python updater tests locally.

### Task 3: GitHub Pages automation and launch shortcuts

**Files:**
- Create: `.github/workflows/deploy.yml`
- Create: `.github/workflows/update-catalog.yml` (or one combined workflow if it prevents duplicate deployment)
- Modify: `README.md`
- Create outside repository: Windows `.url` shortcut on the user's desktop after Pages URL is known.

**Interfaces:**
- Pages deployment artifact contains repository root and generated `releases.json`.
- Workflow uses least-privilege `contents: read`, `pages: write`, and `id-token: write`; updater requires only public unauthenticated Apple lookup.

- [ ] Configure deploy-on-push and scheduled/manual catalog update every six hours.
- [ ] Validate YAML and ensure Pages artifact includes PWA assets and root-relative paths work under `/julia-wolf-music/`.
- [ ] Initialize Git in `julia-wolf/` only, run baseline tests, commit, create approved public repository and push.
- [ ] Enable Pages via GitHub Actions, wait for deployment completion, and verify public HTTPS page/catalog/PWA.
- [ ] Create desktop URL shortcut to the verified Pages address and document Android “Add to Home screen”.
