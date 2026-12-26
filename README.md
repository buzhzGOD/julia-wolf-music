# Julia Wolf — Music

Fan-made static directory of Julia Wolf's releases and official platform links. No backend, no runtime dependencies, no build step.

## Local preview

Serve the repository root with any static HTTP server, for example `python -m http.server 8765`, then open `http://localhost:8765/`. The page reads the published, deduplicated `releases.json` snapshot first and falls back to Apple's public iTunes Lookup endpoint when the snapshot is missing or empty. Use **«Обновить»** to re-fetch the catalog; the latest successful catalog and saved releases live in browser storage. Press `/` to focus search and `Esc` to clear it or close an open player.

The site is self-hosted: Onest variable font files (SIL OFL 1.1, see `fonts/OFL.txt`) and all icons are local. Only official embed iframes (Yandex Music, Spotify, YouTube) and Apple artwork are requested from third parties, and those load on demand.

## Public site and installable app

GitHub Pages deploys on every push to `main`. A scheduled GitHub Actions workflow refreshes the catalog every six hours (UTC) and redeploys the updated snapshot; it can also be run manually from the Actions tab. If Apple is unavailable or returns invalid/empty data, the updater exits non-zero and the last good snapshot stays in the repository. Both workflows upload only the public site files (`_site`), not tests, scripts or docs.

Install the site as an app from the browser menu: on Android Chrome choose **«Установить приложение» / Add to Home screen**; on desktop Chrome or Edge use the install icon in the address bar. Opening the installed app checks for an updated service worker. Background updates while the app is fully closed are not guaranteed. This is a PWA, not an Android APK. The desktop shortcut is `Julia Wolf.url`; keep `Julia Wolf.ico` beside it when copying.

Each release links to Apple Music. Clicking a playable cover or title opens an inline player on the page. For listeners in Russia the priority is: **Яндекс Музыка album** → official **YouTube** video → **Яндекс Музыка track** → Spotify track/album. Multi-track releases with Yandex/YouTube tracks open the track list instead of a blocked Spotify album, so full tracks (and free Apple Music previews) stay reachable without a VPN. Releases mapped to none of these still open their Apple Music track list with previews, and every player bar includes a direct link to open the media on the original service. Spotify and YouTube playback still depends on region, account and connection. Players and embeds are created only when requested.

## Catalog behavior

- `scripts/update_catalog.py` validates Apple's album and song lookups, keeps Julia Wolf releases and safe Apple URLs, attaches track previews and Spotify track IDs, drops cleaned duplicate editions in favor of explicit/original releases, and writes `releases.json` atomically.
- `catalog.js` normalizes and deduplicates data in the browser too, validates every URL with the `URL` parser, maps official Spotify album/track, YouTube and Yandex Music IDs (only verified matching releases), and formats titles, release kinds (single / EP / album) and Russian release counts.
- Track rows offer every available full-play source (Яндекс Музыка, YouTube, Spotify) next to the Apple Music preview, so a service unavailable in your region does not block the rest.
- Filter by album/EP, singles or favorites; search matches titles, artists and track names. Favorites and the last catalog snapshot persist in `localStorage` when available.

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

- Yandex Music artist profile (primary player for Russia): https://music.yandex.ru/artist/11709901
- Spotify artist profile: https://open.spotify.com/artist/5yvGiZLSWJTPBlZpVbPnEZ
- Apple Music artist profile: https://music.apple.com/us/artist/julia-wolf/1482698876
- Official site/store and tour: https://girlsinpurgatory.com / https://girlsinpurgatory.com/pages/tour
- Artist smartlink (Spotify, Instagram, TikTok, X, YouTube, SoundCloud, Discord): https://juliawolf.ffm.to/spotify.OWE

The release list reflects Apple's catalog and may differ by country or omit releases not delivered to Apple Music. Other platform links point to artist-maintained profiles; availability and catalog details are controlled by each service. This is an unofficial fan site and is not affiliated with the artist or label.
