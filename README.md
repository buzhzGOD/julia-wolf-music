# Julia Wolf — Music

Static fan-made directory of Julia Wolf's releases and official links. No dependencies or build step.

## Run

For local development, serve this folder with any static HTTP server. The page loads the published `releases.json` snapshot first and falls back to Apple's public iTunes Lookup endpoint; use **Обновить** to retry. The latest successful catalog and saved releases stay in local browser storage. Press `/` to focus search.

## Public site and app install

GitHub Pages deploys on every push to `main`. GitHub Actions refreshes the official catalog every six hours (UTC) and deploys the updated snapshot. The workflow also supports a manual run from the repository's Actions tab. If Apple is unavailable or returns invalid/empty data, the last good snapshot remains intact.

Install the site as an app from the browser menu: on Android Chrome choose **⋮ → Add to Home screen**; on Windows Chrome or Edge use the install icon in the address bar or the browser menu's **Install this site as an app**. Opening the installed app checks for a new version. Browser background updates while the app is fully closed are not guaranteed.

The site is a Progressive Web App (PWA), not a separate Android APK. The desktop shortcut is `Julia Wolf.url`; keep `Julia Wolf.ico` beside it when copying the shortcut.

Each release card can expand its Apple Music track list and play official short audio previews directly on this site when Apple provides them. Use the track or release link for full playback in Apple Music. The Spotify artist player is also embedded from Julia Wolf's verified profile; full playback, login requirements, and regional availability are controlled by Spotify.

## Official sources verified

- Spotify artist profile: https://open.spotify.com/artist/5yvGiZLSWJTPBlZpVbPnEZ
- Apple Music artist profile: https://music.apple.com/us/artist/julia-wolf/1482698876
- Official site/store: https://girlsinpurgatory.com
- Artist smartlink (Spotify, Instagram, TikTok, X, YouTube, SoundCloud, Discord): https://juliawolf.ffm.to/spotify.OWE

The release list reflects Apple's catalog and may differ by country or omit releases that have not been delivered to Apple Music. Links to the other services point to artist-maintained profiles; availability and catalog details are controlled by each service.
