# Julia Wolf Music Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a static Russian-language site that shows Julia Wolf's latest releases and verified official links.

**Architecture:** Vanilla browser HTML/CSS/JS. Load release collections from Apple's public lookup endpoint with JSONP; normalize and sort records in a small shared catalog module, then render searchable/filterable release entries.

**Tech Stack:** HTML, CSS, browser JavaScript, Node.js built-in test runner.

**Spec:** `docs/superpowers/specs/2026-12-22-julia-wolf-music-design.md`

## Global Constraints

- Keep all app files under `julia-wolf/`; do not modify the surrounding Obscura files.
- No build step, dependencies, backend, or user accounts.
- Use only verified artist profiles and show the unaffiliated-site notice.
- Validate untrusted catalog fields before rendering links or dates.

## Review Focus

- Malformed records or unsafe external URLs: normalization tests reject them.
- Missing or invalid release dates and artwork: normalization/rendering use safe fallbacks.
- Empty search results and failed catalog request: present a clear status/fallback.
- Repeated refresh or stale JSONP response: ignore obsolete request callbacks.
- Small screens and keyboard/reduced-motion users: responsive CSS, focus styles, and reduced-motion rule.

---

### Task 1: Normalize the Apple catalog

**Files:** `catalog.js`, `tests/catalog.test.cjs`

**Interfaces:** `normalizeReleases(records)` returns normalized collection entries sorted newest first and exports to browser and CommonJS.

- [x] Write tests for artist/collaboration filtering, ordering, malformed records, invalid dates, missing artwork, and Apple Music URL validation.
- [x] Run tests before implementation and confirm expected failure.
- [x] Implement normalization and rerun `node --test tests/catalog.test.cjs`.

### Task 2: Build the static release and official-link page

**Files:** `index.html`, `app.js`, `styles.css`, `README.md`

**Interfaces:** `app.js` uses `JuliaWolfCatalog.normalizeReleases`, a per-request JSONP callback named `__juliaWolfCatalog${requestId}`, and page controls `#search-input`, `[data-filter]`, `#refresh-button`, and `#show-more`.

- [x] Add the Russian release, search, filter, and official-link interface with accessibility and responsive styles.
- [x] Load Apple catalog on open and manual refresh; render safe fallbacks on errors.
- [x] Document local serving, official source URLs, and catalog limitations.

### Task 3: Verify and record

**Files:** `docs/superpowers/specs/2026-12-22-julia-wolf-music-design.md`, this plan.

- [x] Run tests and `node --check app.js` / `node --check catalog.js`.
- [x] Verify rendered Apple catalog and search/filter interactions in the local browser.
- [x] Keep all new project files under `julia-wolf/`.

### Task 4: Add Spotify and daily-use features

**Files:** `index.html`, `app.js`, `catalog.js`, `site-state.js`, `styles.css`, `tests/state.test.cjs`, `tests/catalog.test.cjs`, `README.md`.

- [x] Test local favorites and catalog-cache persistence, including corrupted values.
- [x] Add the official Spotify artist embed, saved-release filter, local catalog cache, and `/` search shortcut.
- [x] Validate cached links and artwork before rendering.
- [x] Run all tests and syntax checks; verify persistence and interactions in the local browser.
