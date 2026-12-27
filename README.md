# Julia Wolf — Music

Fan-made static directory of Julia Wolf's releases with its own preview player. No backend, no runtime dependencies, no build step.

## Local preview

Serve the repository root with any static HTTP server, for example `python -m http.server 8765`, then open `http://localhost:8765/`. The page reads the published, deduplicated `releases.json` snapshot first and falls back to Apple's public iTunes Lookup endpoint when the snapshot is missing or empty. Use **«Обновить»** to re-fetch the catalog; the latest successful catalog and saved releases live in browser storage. Press `/` to focus search, and `Esc` to close the queue/full-version sheet or clear search. Search and filters stay pinned at the top while scrolling. Clicking a release cover starts playback: tracks mapped on Yandex Music play full-length through the site's dock (a hidden Yandex Music iframe, full audio requires a Yandex Plus account), everything else falls back to the 30-second Apple Music preview in the same dock. The release title or «Треки · N» opens its track list.

The site is self-hosted: Onest variable font files (SIL OFL 1.1, see `fonts/OFL.txt`), icons and styles are local. Third parties are contacted only for Apple artwork/previews and, on demand, one official embed iframe (Yandex Music or Spotify) plus direct links.

## Playback

- One fixed bottom dock is the site's only player. It plays 30-second Apple Music previews (`previewUrl`), which work in Russia without a VPN and need no account. Play/pause, previous/next playable track, seek, volume, queue, auto-advance within a release, keyboard focus states and Media Session controls are built in.
- Every release cover starts that release's first playable preview in one click; clicking the cover of the current release again toggles pause/resume. Every track row starts its preview in the dock too. Releases with no playable preview (including releases without tracks) open their list with links instead.
- Above the dock there is one shared full-version sheet, created only when requested and never more than one iframe at a time. Pausing or starting a preview closes it; opening it pauses the preview.
- Full-version source priority: verified **Yandex Music** track, then verified Yandex Music release album. If neither is mapped, the sheet offers **Spotify** (track, then release album) for the current track. Tracks mapped to Yandex Music never show Spotify, and tracks without any verified mapping keep preview playback and an Apple Music link only. The sheet also carries a direct link to open the release on the source service.
- A release without tracks offers a Spotify album embed only when its album is mapped, otherwise an Apple Music link.
- Opening Yandex Music, Spotify or Apple Music still depends on region, account and connection. Preview playback itself depends only on access to Apple's audio CDN.

## Catalog behavior

- `scripts/update_catalog.py` validates Apple's album and song lookups, keeps Julia Wolf releases and safe Apple URLs, attaches track previews and Spotify track IDs, drops cleaned duplicate editions in favor of explicit/original releases, and writes `releases.json` atomically.
- `catalog.js` normalizes and deduplicates data in the browser too, validates every URL with the `URL` parser, maps official Yandex Music and Spotify IDs (Yandex IDs are verified matches only), chooses the full-playback source and formats titles, release kinds (single / EP / album) and Russian release counts.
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
