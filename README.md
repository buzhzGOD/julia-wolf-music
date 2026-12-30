# Julia Wolf — Music

Fan-made static directory of Julia Wolf's releases with its own player. No backend, no runtime dependencies, no build step.

## Local preview

Serve the repository root with any static HTTP server, for example `python -m http.server 8765`, then open `http://localhost:8765/`. The page reads the published, deduplicated `releases.json` snapshot first and falls back to Apple's public iTunes Lookup endpoint when the snapshot is missing or empty. Use **«Обновить»** to re-fetch the catalog; the latest successful catalog and saved releases live in browser storage. Press `/` to focus search, and `Esc` to close the queue/full-version sheet or clear search. Search and filters stay pinned at the top while scrolling. Click a cover, a track row, «Слушать» or «Случайный» in the hero: tracks with a free official SoundCloud upload play full-length for free through the site's dock (hidden SoundCloud widget), then Yandex Music–mapped tracks play full-length through a hidden Yandex Music iframe (requires Yandex Plus), everything else falls back to the 30-second Apple Music preview in the same dock. The release title or «Треки · N» opens its track list.

The site is self-hosted: Onest variable font files (SIL OFL 1.1, see `fonts/OFL.txt`), icons and styles are local. Third parties are contacted only for Apple artwork/previews and, on demand, the SoundCloud widget API/iframe, a Yandex Music engine iframe or one official embed iframe (Yandex Music or Spotify) plus direct links.

## Playback

- One fixed bottom dock is the site's only player. Full tracks with a free official SoundCloud upload (24 catalog titles, including «WITH ME») play full-length and seekable through the hidden SoundCloud widget engine, and the dock's play/pause, seek, volume and queue controls drive it. Other Yandex Music–mapped tracks play full-length through the hidden engine (requires a Yandex Plus account on the user's side); everything else plays 30-second Apple Music previews in the dock. Auto-advance within a release, keyboard focus states and Media Session controls are built in.
- Every release cover starts that release's first playable track in one click (the play badge is always visible); clicking the cover of the current release again toggles pause/resume. Track rows start their track in the dock too. The hero also offers a one-click «Случайный» random track. Releases with no playable preview (including releases without tracks) open their list with links instead.
- Above the dock there is one shared full-version sheet, created only when requested and never more than one iframe at a time, for tracks without a SoundCloud/Yandex full-track engine. Pausing or starting a track closes it; opening it pauses playback.
- Full-version source priority: free official SoundCloud widget, then verified **Yandex Music** track, then verified Yandex Music release album. If neither is mapped, the sheet offers **Spotify** (track, then release album) for the current track. Tracks with a SoundCloud or Yandex Music engine never show Spotify, and tracks without any verified mapping keep preview playback and an Apple Music link only. The sheet also carries a direct link to open the release on the source service.
- A release without tracks offers a Spotify album embed only when its album is mapped, otherwise an Apple Music link.
- Opening Yandex Music, Spotify or Apple Music still depends on region, account and connection. Preview playback itself depends only on access to Apple's audio CDN.

## Catalog behavior

- `scripts/update_catalog.py` validates Apple's album and song lookups, keeps Julia Wolf releases and safe Apple URLs, attaches track previews and Spotify track IDs, drops cleaned duplicate editions in favor of explicit/original releases, and writes `releases.json` atomically.
- `catalog.js` normalizes and deduplicates data in the browser too, validates every URL with the `URL` parser, maps official SoundCloud, Yandex Music and Spotify IDs (Yandex IDs are verified matches only), chooses the full-playback source and formats titles, release kinds (single / EP / album) and Russian release counts.
- Filter by album/EP, singles or favorites; search matches titles, artists and track names. Favorites and the last catalog snapshot persist in `localStorage` when available.

## Public site and installable app

GitHub Pages deploys on every push to `main`. A scheduled GitHub Actions workflow refreshes the catalog every six hours (UTC) and redeploys the updated snapshot; it can also be run manually from the Actions tab. If Apple is unavailable or returns invalid/empty data, the updater exits non-zero and the last good snapshot stays in the repository. Both workflows upload only the public site files (`_site`), not tests, scripts or docs.

Install the site as an app from the browser menu: on Android Chrome choose **«Установить приложение» / Add to Home screen**; on desktop Chrome or Edge use the install icon in the address bar. Opening the installed app checks for an updated service worker. Background updates while the app is fully closed are not guaranteed. This is a PWA, not an Android APK. The desktop shortcut is `Julia Wolf.url`; keep `Julia Wolf.ico` beside it when copying.

## Tests

```sh
node --test tests/*.test.cjs
python -m unittest discover -s tests -p 'test_*.py'
node --check app.js
node --check catalog.js
node --check site-state.js
node --check pwa.js
node --check sw.js
python scripts/generate_icons.py
```

## Official sources verified

- Yandex Music artist profile (full versions for verified releases): https://music.yandex.ru/artist/11709901
- Spotify artist profile (full-version fallback where mapped): https://open.spotify.com/artist/5yvGiZLSWJTPBlZpVbPnEZ
- Apple Music artist profile (previews and direct links): https://music.apple.com/us/artist/julia-wolf/1482698876
- Official site/store and tour: https://girlsinpurgatory.com / https://girlsinpurgatory.com/pages/tour
- Artist smartlink (Spotify, Instagram, TikTok, X, YouTube, SoundCloud, Discord): https://juliawolf.ffm.to/spotify.OWE

The release list reflects Apple's catalog and may differ by country or omit releases not delivered to Apple Music. Yandex Music and Spotify mappings cover only releases that could be verified, and availability is controlled by each service. Other platform links point to artist-maintained profiles. This is an unofficial fan site and is not affiliated with the artist or label.


## Upgrade P0-P3

- **Deep links**: playing a track syncs `?release=<apple url>&track=<index>` to the address bar; opening such a link selects the track, opens the release and scrolls to it without autoplaying.
- **Track favorites**: the heart on each track row and in the dock stores liked tracks in `localStorage`; the `Любимые треки` filter lists releases with liked tracks and the `▶ Играть любимые` button plays a continuous liked mix.
- **Shuffle and repeat**: the dock has `Перемешать` (shuffle across the whole catalog) and `Повтор` (off → all → one); previous/next follow the active mode.
- **Resume**: the last selected release, track, position and volume are stored in `localStorage` and restored paused (without autoplay) on the next visit.
- **Keyboard and media keys**: Space play/pause, `/` search, arrows seek ±5 s, `M` mute, `F` like the current track; Media Session adds seek forward/backward/seekto.
- **Sorting and about**: `Сначала новые / Сначала старые / По алфавиту`, compact artist block, `?q=` search prefill and a 404 page with search.
- **Coverage badge**: every release card shows whether its tracks have full versions (`Полные версии`, `Полные: N/M`) or only 30-second previews.
- **SoundCloud scanner**: `node scripts/scan-soundcloud.cjs` reports full-track coverage (`24/70`, 34%) and new ALLOW candidates; the catalog workflow runs it on every refresh.
- **PWA and performance**: artwork `srcset` (300/600/900 px), SW cache-first for fonts/images and stale-while-revalidate for `releases.json` (`julia-wolf-shell-v16`).

## Full-length playback for the whole catalog

- **Priority**: SoundCloud hidden widget (official public uploads) → proxied audio stream (`YOUTUBE_TRACKS` video id + Invidious `latest_version` hosts rotation) → Yandex Music iframe → Apple 30-second preview fallback.
- **Coverage**: `YOUTUBE_AUDIO_TRACKS` maps all 70 unique titles (100/100 catalog entries); `youtubeAudioUrls` returns host-fallback URLs tried automatically on load errors; `youtubeTrackIdForTitle` prefers exact-case titles over lowercase ones (old `2MUCHPRESSURE` vs new `PRESSURE` versions).
- **Fallbacks**: if a stream fails on every host, the player drops to Yandex/preview when available, otherwise shows the retry label in the dock.

## Polish pass

- **Restore without noise**: the saved last track restores into the dock paused, without opening a release panel, scrolling the grid or adding `?release=` to a clean URL; only explicit deep links open and scroll to the release.
- **«Все треки»**: a hero button starts a continuous in-order queue through the whole catalog; «Слушать» plays the latest release and «Случайный» picks a random track.
- **Mobile**: catalog bar fits two rows (search + sort, then a single horizontally scrollable filter row), hero actions become three 40 px round buttons, grid stays two columns.
- **Copy**: meta/OG/Twitter, JSON-LD, about text and track panel note now say plainly that every track plays in full, free, without sign-up or VPN.
- **Quality selector**: Apple Music-style tiers in the dock — Lossless (best available stream: Opus 160 кбит/с VBR / itag 251, fallback AAC 128), Высокое (AAC 128 кбит/с, fallback AAC 48) and Эконом (AAC 48 кбит/с, fallback AAC 128). Lossless is the default; free public sources top out at Opus ~160 кбит/с, so it is the maximum fidelity available, not ALAC. Changing it reloads the current stream at the same position without interrupting playback; the fallback itag is used automatically if the preferred one fails on every host. SoundCloud widget, Yandex embed and Apple previews keep their own quality. SW cache is now `julia-wolf-shell-v19`.
- **Sound enhancement**: the dock «Звук» button opens a sheet with five Web Audio presets — Оригинал (flat), Студия (default: deeper bass, clearer voice, airy highs, gentle limiter), Тёплый, Бас and Вокал. The chain is preamp → 115 Hz lowshelf → 320 Hz body → 3.2 kHz presence → 10.5 kHz highshelf → DynamicsCompressor, switched live with `setTargetAtTime` and persisted in `julia-wolf-sound`. Stream binding is CORS-safe: previews (Apple `Access-Control-Allow-Origin: *`) bind immediately, proxied streams are probed first and upgraded in place without losing position, so a source without CORS still plays plain instead of going silent. SoundCloud and Yandex embeds are left untouched.
