# Minimal Fast Access Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Make the site visually quieter and reduce playback to one click: covers play previews immediately, hero becomes a compact latest-release strip, and search/filters stay visible while scrolling.

**Architecture:** Static HTML/CSS/JS shell (`index.html`, `styles.css`, `app.js`) with existing `catalog.js` data helpers and service worker. Cover buttons get a new play action delegated in `app.js`; title and «Треки · N» keep the existing panel toggle. No frameworks, no new dependencies.

**Tech Stack:** Semantic HTML, CSS, vanilla JS, Node `node:test` static shell checks, Python catalog updater tests, local Playwright/Edge verification script outside the repo.

**Spec:** `docs/superpowers/specs/2026-12-26-minimal-fast-access-design.md`

## Global Constraints

- No backend, accounts, new runtime dependencies, external fonts/assets, autoplay with sound on page load, or build step.
- Keep existing visual tokens (`--paper: #F3EFE8`, `--ink: #17141B`, `--cherry: #C92A46`, `--dock: #151219`, `--lime: #D8F36A`), Onest self-hosted fonts, single dock player, one shared full-version sheet with at most one iframe.
- Full-version priority unchanged: verified Yandex Music track/album → Spotify track/album only when no Yandex mapping → preview-only; zero-track Spotify album embed only when mapped.
- Cover click with playable preview: play first playable (or resume current paused track of same release); same playing release pauses. Titles and «Треки · N» only toggle the track list. No-playable releases toggle the list from the cover.
- No `.play-hint`, `.source-note`, `.hero-art`/`.hero-star`/`.hero-vinyl`/`.hero-lead`/`.hero-note`, `.release-artist` in final UI/source.
- Cards show title, type, year (full date in `title`/`aria-label`), favorite, «Треки · N». `#hero-play` has accessible name via `aria-label` (needed when text hides on narrow screens).
- Sticky `.catalog-bar` must not create horizontal overflow at 320–1440 px.
- All existing tests pass before deploy; never claim live deploy without verifying GitHub Actions and the live URL.

## Review Focus

- Same-release paused at a non-first track: clicking its cover resumes that same track, not track 1; clicking while playing pauses and shows the play icon/label.
- Releases with zero playable previews: cover has no play icon and opens the list; empty-state Spotify album / Apple links still work.
- Panel/playback independence: clicking a cover while a panel is open starts it without closing that panel; clicking title/«Треки · N» toggles only the panel and never stops audio.
- Repeated cover activation during loading/error: second click pauses cleanly (no unhandled promise, no stuck spinner/label); retry via cover after an error works.
- Sticky catalog bar on 320 px and while scrolling: stays visible, remains readable over cards, does not obstruct focused controls or overflow horizontally.

---

### Task 1: Minimal shell, compact hero, sticky catalog bar and slimmer cards

**Files:**
- Modify: `index.html:96-170` (hero, catalog section)
- Modify: `styles.css` (hero, `.catalog-bar`, card meta, responsive rules)
- Test: `tests/pwa.test.cjs`

**Interfaces:**
- Consumes existing IDs `#hero-play`, `#hero-cover`, `#hero-release-title`, `#hero-release-date`, `#search-input`, `.filter-button`, `#release-list`.
- Produces markup/classes: `.hero-latest` containing `#hero-cover`, `.hero-caption` (`#hero-release-title`, `#hero-release-date`), `#hero-play`; CSS sticky `.catalog-bar`; no artist markup in cards.

- [x] **Step 1: Write the failing static shell test** in `tests/pwa.test.cjs`:

```js
test('minimal shell keeps a compact hero, sticky catalog bar and no duplicate hints', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const styles = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  assert.match(html, /class="hero-latest"/);
  assert.match(html, /id="hero-cover"/);
  assert.match(html, /id="hero-release-title"/);
  assert.match(html, /id="hero-release-date"/);
  assert.match(html, /id="hero-play"[\s\S]*?<span>Слушать<\/span>/);
  assert.doesNotMatch(html, /hero-art|hero-star|hero-vinyl|hero-lead|hero-note|play-hint|source-note/);
  assert.match(styles, /\.catalog-bar\s*\{[^}]*position:\s*sticky/s);
  assert.doesNotMatch(styles, /\.hero-art|\.hero-star|\.hero-vinyl|\.hero-lead|\.hero-note|\.play-hint|\.source-note|\.release-artist/);
});
```

- [x] **Step 2: Run the test to verify it fails**

Run: `node --test tests/pwa.test.cjs`
Expected: FAIL on missing `.hero-latest` / `position: sticky` assertions.

- [x] **Step 3: Replace hero markup in `index.html`** with:

```html
<section class="hero" aria-labelledby="hero-title">
  <div class="hero-inner">
    <div class="hero-copy">
      <p class="hero-kicker">Официальная музыка и релизы</p>
      <h1 class="hero-title" id="hero-title"><span class="hero-name">Julia Wolf.</span> <span class="hero-line">Звучит отсюда.</span></h1>
    </div>
    <div class="hero-latest">
      <div class="hero-cover" id="hero-cover" role="img" aria-label="Обложка последнего релиза Julia Wolf">
        <span class="cover-fallback" aria-hidden="true"><span>JW</span></span>
      </div>
      <div class="hero-caption">
        <span class="hero-caption-label">Последний релиз</span>
        <span class="hero-caption-title" id="hero-release-title">Загружаем каталог…</span>
        <span class="hero-caption-date" id="hero-release-date">Свежие релизы</span>
      </div>
      <button type="button" id="hero-play" class="hero-play" disabled aria-label="Слушать последний релиз">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5Z"/></svg>
        <span>Слушать</span>
      </button>
    </div>
  </div>
</section>
```

Remove `<p class="play-hint">…</p>` and `<p class="source-note">…</p>` from the releases section. Keep `.releases-head`, `.catalog-bar` children, `#release-list`, `#show-more`, and noscript intact.

- [x] **Step 4: Rewrite hero CSS in `styles.css`** (replace old lines 185–348 rules):

```css
.hero { border-bottom: 1px solid var(--line); }
.hero-inner {
  width: var(--page);
  margin: 0 auto;
  padding: clamp(22px, 3vw, 36px) 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
  align-items: center;
  gap: clamp(20px, 4vw, 56px);
}
.hero-copy { min-width: 0; }
.hero-kicker { margin-bottom: 10px; font-size: 12.5px; font-weight: 650; letter-spacing: 0.02em; color: var(--muted); }
.hero-title { font-weight: 840; font-size: clamp(34px, 4.6vw, 56px); line-height: 1; letter-spacing: -0.05em; overflow-wrap: anywhere; }
.hero-name, .hero-line { display: inline; }
.hero-line { color: var(--cherry); }
.hero-latest {
  min-width: 0;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: clamp(12px, 2vw, 20px);
  padding: 12px 14px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--surface);
}
.hero-cover {
  position: relative;
  width: clamp(64px, 7vw, 92px);
  aspect-ratio: 1;
  border-radius: var(--radius-cover);
  overflow: hidden;
  background: linear-gradient(140deg, #2a2333, #573044 55%, #C92A46);
  background-size: cover;
  background-position: center;
}
.hero-cover .cover-fallback { font-size: clamp(20px, 3vw, 30px); }
.hero-caption { display: grid; gap: 2px; min-width: 0; }
.hero-caption-label { font-size: 12px; font-weight: 600; color: var(--cherry); }
.hero-caption-title { font-size: 15px; font-weight: 750; letter-spacing: -0.02em; overflow-wrap: anywhere; }
.hero-caption-date { font-size: 12.5px; color: var(--muted); }
.hero-play {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  min-height: 44px; padding: 10px 18px 10px 15px;
  border: 1px solid var(--ink); border-radius: 999px;
  background: var(--ink); color: var(--surface);
  font-size: 14px; font-weight: 650; letter-spacing: -0.01em;
  transition: background 0.2s var(--ease), border-color 0.2s var(--ease), transform 0.2s var(--ease);
}
.hero-play svg { width: 17px; height: 17px; fill: currentColor; flex: none; }
.hero-play:hover:not(:disabled) { background: var(--cherry); border-color: var(--cherry); transform: translateY(-1px); }
.hero-play:disabled { opacity: 0.45; cursor: default; }
```

Keep the shared `.cover-fallback` base rule (positioning, flex/grid centering, weight, letter spacing, color) and `.hero-cover.has-image .cover-fallback { display: none; }`.

- [x] **Step 5: Make `.catalog-bar` sticky and slim card CSS in `styles.css`**

`.catalog-bar` becomes:

```css
.catalog-bar {
  position: sticky;
  top: 10px;
  z-index: 20;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 20px;
  margin: 22px -12px 0;
  padding: 8px 12px;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: rgba(243, 239, 232, 0.94);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  box-shadow: 0 10px 26px -24px rgba(23, 20, 27, 0.5);
}
```

Remove `.play-hint`, `.source-note`, `.release-artist` and old hero media rules. `.cover-play` becomes always visible: default `opacity: 1; transform: none;` (remove opacity/transform hiding and hover reveal selectors), keep lime circle. Add `.cover-button.is-list-only .cover-play { display: none; }`. Adjust `.release-sub` margin-top to 6px; `.release-meta` margin-top to 10px. Offsets: `html { scroll-padding-top: 96px; }` if needed for sticky overlap.

Responsive updates:
- `@media (max-width: 820px)`: replace hero rules with `.hero-inner { grid-template-columns: minmax(0, 1fr); gap: 16px; }`, `.hero-title { font-size: clamp(32px, 7vw, 46px); }`.
- `@media (max-width: 640px)`: remove `.hero-actions` and `.hero-note br`; add `.hero-inner { padding: 16px 0 18px; }`, `.hero-latest { gap: 10px; padding: 10px; }`, `.hero-cover { width: 56px; }`, `.catalog-bar { top: 6px; margin-inline: -6px; padding: 8px; border-radius: 16px; gap: 8px; }`.
- `@media (max-width: 400px)`: remove `.hero-art`, `.release-artist`; set `.hero-title { font-size: clamp(30px, 9vw, 40px); }`, `.hero-cover { width: 50px; }`, `.hero-play { width: 44px; padding: 0; }`, `.hero-play span { display: none; }`.
- Keep dock/sheet media rules untouched.

- [x] **Step 6: Run tests and syntax checks**

Run: `node --test tests/pwa.test.cjs && node --check app.js`
Expected: all PWA tests PASS; syntax OK. (Card markup/JS catches up in Task 2.)

- [x] **Step 7: Commit**

```bash
git add index.html styles.css tests/pwa.test.cjs docs/superpowers/specs/2026-12-26-minimal-fast-access-design.md
git commit -m "Simplify hero and catalog shell for faster access"
```

---

### Task 2: Cover click plays previews; title/«Треки» toggles lists; slimmer metadata

**Files:**
- Modify: `app.js` (hero update, `releaseCard`, helpers, `syncTrackState`, `playRelease`, click delegation, labels)
- Test: `tests/pwa.test.cjs`

**Interfaces:**
- Consumes `playableIndexes(release)`, `firstPlayable(release)`, `hasPreview(track)`, `playTrackFromRelease(release, index)`, `playAudio()`, `pausePreview()`, `releaseByUrl(url)`, existing `PLAY_SVG`, `syncPanelTriggerLabels(card, release, open)`, `toggleReleasePanel(card, release)`.
- Produces `PLAY_SVG`, `PAUSE_SVG`; `yearLabel(value: string) -> string`; `playRelease(release)`; `syncCoverState()`; `.cover-button[data-play-release]` / `.cover-button.is-list-only[data-toggle-release]`; `.cover-play[data-state="play"|"pause"]`.

- [x] **Step 1: Write the failing interaction contract test** in `tests/pwa.test.cjs`:

```js
test('covers play releases while titles and track toggles own the list panel', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.match(app, /data-play-release="\$\{esc\(release\.url\)\}"/);
  assert.match(app, /function playRelease\(release\)/);
  assert.match(app, /function syncCoverState\(\)/);
  assert.match(app, /function yearLabel\(value\)/);
  assert.match(app, /const PAUSE_SVG =/);
  assert.match(app, /heroPlay\.setAttribute\('aria-label'/);
  assert.doesNotMatch(app, /class="release-artist"/);
});
```

- [x] **Step 2: Run test to verify it fails**

Run: `node --test tests/pwa.test.cjs`
Expected: FAIL on missing `data-play-release` / `playRelease` / `yearLabel`.

- [x] **Step 3: Add helpers and constants in `app.js`**

Next to `PLAY_SVG`:

```js
const PAUSE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7Zm6.5 0H17v14h-3.5Z"/></svg>';
```

Next to `dateLabel`:

```js
function yearLabel(value) {
  const date = validDate(value);
  return date ? String(date.getUTCFullYear()) : '';
}
```

- [x] **Step 4: Update `updateHero()`**

- Empty catalog branch: `heroPlay.setAttribute('aria-label', 'Слушать последний релиз')`.
- After computing playable state:
```js
const title = catalog.displayTitle(release.title);
const playable = firstPlayable(release) >= 0;
heroPlay.disabled = !playable;
heroPlay.setAttribute('aria-label', playable ? `Слушать последний релиз: «${title}»` : 'У последнего релиза нет доступных превью');
```
- Use `artworkFor(release.artwork, 200)` for the compact thumbnail probe instead of 600.

- [x] **Step 5: Update `releaseCard(release, index)`**

- Compute:
```js
const canPlay = playableIndexes(release).length > 0;
const isPlaying = isCurrent && player.playing;
const coverLabel = canPlay
  ? (isPlaying ? 'Пауза' : isCurrent ? `Продолжить релиз «${title}»` : `Слушать релиз «${title}»`)
  : `${isOpen ? 'Скрыть' : 'Открыть'} треки релиза «${title}»`;
const coverAction = canPlay
  ? `data-play-release="${esc(release.url)}" aria-label="${esc(coverLabel)}"`
  : `data-toggle-release aria-expanded="${isOpen}" aria-controls="${panelId}" aria-label="${esc(coverLabel)}"`;
const toggleLabel = isOpen ? 'Свернуть' : (tracks.length ? `Треки · ${tracks.length}` : 'Треков пока нет');
const year = yearLabel(release.date);
const dateMarkup = release.date && year
  ? `<time datetime="${esc(release.date)}" title="${esc(dateLabel(release.date))}" aria-label="${esc(dateLabel(release.date))}">${year}</time>`
  : '<span>Дата не указана</span>';
```
- Cover button markup:
```html
<button type="button" class="cover-button${artwork ? ' has-image' : ''}${canPlay ? '' : ' is-list-only'}" ${coverAction}>
  ${artwork}
  <span class="cover-fallback" aria-hidden="true"><span>JW</span></span>
  <span class="cover-play" data-state="${isPlaying ? 'pause' : 'play'}" aria-hidden="true">${isPlaying ? PAUSE_SVG : PLAY_SVG}</span>
</button>
```
- Remove `<p class="release-artist">…</p>`; use `${dateMarkup}` in `.release-sub` in place of long `date`.
- Keep `.release-title-button` and `.track-toggle` on `data-toggle-release` with `aria-expanded`/`aria-controls`.

- [x] **Step 6: Add cover state sync and play action**

Add after `syncTrackState` card loop (call from `syncTrackState`):

```js
function syncCoverState() {
  list.querySelectorAll('.cover-button[data-play-release]').forEach((button) => {
    const release = releaseByUrl(button.dataset.playRelease);
    if (!release) return;
    const title = catalog.displayTitle(release.title);
    const isCurrent = Boolean(player.release && player.release.url === release.url);
    const isPlaying = isCurrent && player.playing;
    button.setAttribute('aria-label', isPlaying ? 'Пауза' : isCurrent ? `Продолжить релиз «${title}»` : `Слушать релиз «${title}»`);
    const icon = button.querySelector('.cover-play');
    const state = isPlaying ? 'pause' : 'play';
    if (icon && icon.dataset.state !== state) {
      icon.dataset.state = state;
      icon.innerHTML = isPlaying ? PAUSE_SVG : PLAY_SVG;
    }
  });
}
```

`syncTrackState()` calls `syncCoverState()` after toggling `.is-current-release` on cards.

Add after `playTrackFromRelease`:

```js
function playRelease(release) {
  if (!release || playableIndexes(release).length === 0) return;
  if (player.release && player.release.url === release.url) {
    const active = player.playing || (!audio.paused && !audio.ended);
    if (active) { pausePreview(); return; }
    if (hasPreview(releaseTracks(release)[player.trackIndex])) { playAudio(); return; }
  }
  playTrackFromRelease(release, firstPlayable(release));
}
```

- [x] **Step 7: Update panel labels and click delegation**

In `syncPanelTriggerLabels(card, release, open)` update cover only when it is list-only:

```js
const cover = card.querySelector('.cover-button');
if (cover && !cover.hasAttribute('data-play-release')) {
  cover.setAttribute('aria-label', `${open ? 'Скрыть' : 'Открыть'} треки релиза «${title}»`);
}
```

In the `list` click listener, before the `[data-toggle-release]` branch:

```js
const coverPlay = target.closest('[data-play-release]');
if (coverPlay) {
  const release = releaseByUrl(coverPlay.dataset.playRelease);
  if (release) playRelease(release);
  return;
}
```

Keep `toggleReleasePanel`, favorites, track rows, empty actions, error delegation, hero click handler and full-version logic unchanged.

- [x] **Step 8: Run checks and commit**

Run: `node --check app.js; node --test tests/*.test.cjs`
Expected: syntax OK, all Node tests PASS.

```bash
git add app.js tests/pwa.test.cjs
git commit -m "Play release previews directly from cover clicks"
```

---

### Task 3: Docs and service worker cache bump

**Files:**
- Modify: `sw.js` (`CACHE`)
- Modify: `README.md`
- Modify: `tests/pwa.test.cjs` (cache version assertion)
- Update: `docs/superpowers/plans/2026-12-26-minimal-fast-access.md` (tick tasks after completion)

**Interfaces:**
- Produces cache name `julia-wolf-shell-v10`; README reflects one-click covers and sticky search.

- [x] **Step 1: Update cache assertion first** in `tests/pwa.test.cjs` redesign test: `assert.match(worker, /julia-wolf-shell-v10/);` Run `node --test tests/pwa.test.cjs`; expect one FAIL on v10.
- [x] **Step 2: Bump `CACHE = 'julia-wolf-shell-v10'` in `sw.js`.**
- [x] **Step 3: Update `README.md`**: under **Local preview**, note cover click plays a preview, title or «Треки · N» opens the list, and search/filters stay pinned while scrolling. Under **Playback**, add one line that every release cover starts its first playable preview in one click (same release toggles pause/resume) and no-preview releases open their list. Keep all source-priority and PWA facts.
- [x] **Step 4: Run tests**: `node --test tests/*.test.cjs` (all pass), Python tests `python -X utf8 -m unittest discover -s tests -p 'test_*.py'` (7 pass).
- [x] **Step 5: Commit**: `git add sw.js README.md tests/pwa.test.cjs docs/superpowers/plans/2026-12-26-minimal-fast-access.md && git commit -m "Bump shell cache and document faster playback"`.

---

### Task 4: Browser verification, fixes, and live deploy

**Files:**
- Temp only: `C:\Users\buzhz\AppData\Local\Temp\opencode\pw\redesign-check.cjs` and `live-redesign.cjs` (not in repo)
- Any code fixes found during audit (repo files above)

**Interfaces:**
- Local base URL `http://127.0.0.1:8765/julia-wolf-music/` (serve `C:\Users\buzhz\Desktop` with `python -m http.server 8765 --bind 127.0.0.1` if not running).
- Live URL `https://buzhzgod.github.io/julia-wolf-music/`.

- [x] **Step 1: Update temp audit script selectors** to open panels via `.release-title-button` / `.track-toggle` instead of `.cover-button`, then add checks:
  - Desktop hero height `<= 260`, mobile `<= 230`; no `.play-hint`/`.source-note`/`.release-artist`; hero shows title/date and «Слушать».
  - `.catalog-bar` stays within viewport top (`0 <= top <= 20`) after scrolling to `<footer>` or deep grid, and is readable over cards.
  - First newest release cover click starts playback (dock `playing`, real `audio.currentTime` increases) and does not open its track panel; clicking same cover again pauses (`paused`, label «Продолжить релиз …», icon state `play` and `svg` play path); clicking again resumes from previous position.
  - `PRESSURE` flow: open panel via `.release-title-button` (11 rows, note «Превью 30 секунд · Apple Music»), click track 2, pause, click `PRESSURE` cover → resumes track 2 (not track 1), cover icon state `pause` while playing; title/«Треки · N» toggle panel without stopping audio; opening `2MUCHPRESSURE` panel via title while `PRESSURE` plays works; clicking its `IN MY ROOM` cover with another panel open plays `IN MY ROOM` without closing the open panel; cover full button label Spotify `.is-spotify`, sheet opens Spotify track iframe 152; Yandex-mapped release (`PRESSURE` or `My Way`) shows Yandex label and no `.is-spotify`.
  - Zero-track `The Year (demo) - Single`: cover has `is-list-only`, no `data-play-release`; click opens panel «Треков пока нет» with Spotify album button (embed 352) and Apple link.
  - Double activation during loading: click cover twice quickly on a paused release → ends paused with no uncaught errors; click again plays. (Use waits for dock state, not fixed sleeps where possible.)
  - Re-run all prior checks: auto-advance, prev/next, seek, volume, queue (list/click current track/escape), Escape focus restore for sheet/queue, search `/` and empty state, filters, favorites add/remove/reset, show more 51, refresh, PWA/SW, offline reload, no own pageerrors/console errors/failed same-origin requests, zero horizontal overflow at 320/360/390/480/600/768/1024/1440, mobile sheet header fits.
  - Screenshots: `redesign-desktop-hero.png`, `redesign-desktop-panel.png`, `redesign-mobile-home.png`, `redesign-mobile-panel.png`, `redesign-mobile-sheet.png`, `redesign-sticky.png`; inspect visually (hero compact, covers readable, sticky bar not obscuring, no broken wrap).
- [x] **Step 2: Run audit** from temp dir: `node redesign-check.cjs > audit-out.txt`; expect summary `failures=0` (all checks pass). Fix any real code issues, rerun Node/Python tests, and commit fixes.
- [x] **Step 3: Push and verify deploy**: `git status --short` clean; `git push origin main`; check GitHub Actions Pages workflow run for new HEAD is `success`; wait for deploy; in fresh Playwright context run updated `live-redesign.cjs` against live URL checking compact hero, cover click plays preview, title opens list, Spotify fallback on `IN MY ROOM`, Yandex sheet on `PRESSURE`, zero overflow, SW cache `julia-wolf-shell-v10` (reload once if old worker controls page), offline reload. Expect live checks all pass; record run ID and results.
- [ ] **Step 4: Update progress tree** `ses_d520b8ea3ffeGQb5g4fs1aNJPN`: mark children done and parent `jw-minimal` done; final reply to user in Russian with what changed, test results, and live link.
